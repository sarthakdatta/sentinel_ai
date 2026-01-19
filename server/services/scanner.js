const { chromium } = require('playwright');
const cheerio = require('cheerio');
const AccessibilityEngine = require('./accessibilityEngine');
const trackerDatabase = require('./trackerDatabase');
const CookieClassifier = require('./cookieClassifier');

class WebsiteScanner {
  constructor() {
    this.browser = null;
    this.accessibilityEngine = new AccessibilityEngine();
    this.cookieClassifier = new CookieClassifier();
  }

  async init() {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless: true,
        args: [
          '--no-sandbox', 
          '--disable-setuid-sandbox',
          '--disable-blink-features=AutomationControlled',
          '--disable-dev-shm-usage',
          '--ignore-certificate-errors',
          '--ignore-ssl-errors',
          '--disable-http2', // Force HTTP/1.1 to avoid HTTP/2 protocol errors
          '--disable-quic', // Disable QUIC protocol
          '--enable-features=NetworkService,NetworkServiceInProcess',
        ],
        timeout: 120000, // 2 minutes for browser launch
      });
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async crawl(url, options = {}) {
    const {
      maxPages = 500,        // Maximum number of pages to scan
      maxDepth = 10,         // Maximum crawl depth
      maxCrawlTime = 600000, // 10 minutes max crawl time
      waitForNetworkIdle = true, // Better SPA support
      runAccessibilityAnalysis = true, // Run axe-core on each page
    } = options;

    await this.init();
    
    // Try to create context with HTTP/1.1 preference
    let context, page;
    try {
      context = await this.browser.newContext({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        viewport: { width: 1920, height: 1080 },
        navigationTimeout: 60000,
        ignoreHTTPSErrors: true,
        // Add extra headers to appear more like a real browser
        extraHTTPHeaders: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate',
          'Connection': 'keep-alive', // HTTP/1.1 connection
          'Upgrade-Insecure-Requests': '1',
        },
      });
      page = await context.newPage();
      
      // Try to disable HTTP/2 via CDP (Chrome DevTools Protocol)
      try {
        const client = await context.newCDPSession(page);
        await client.send('Network.enable');
        // Force HTTP/1.1 by setting protocol preferences
        await client.send('Network.setUserAgentOverride', {
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        });
      } catch (cdpError) {
        // CDP might not be available, continue without it
        console.log('CDP session not available, continuing without HTTP/2 override');
      }
    } catch (error) {
      console.error('Failed to create browser context:', error);
      throw error;
    }
    
    // Set default timeout for page operations
    page.setDefaultTimeout(60000);
    page.setDefaultNavigationTimeout(60000);

    const baseUrl = new URL(url);
    const baseDomain = baseUrl.hostname;
    
    const scanData = {
      url,
      pages: {},
      cookies: [],
      scripts: [],
      forms: [],
      images: [],
      headers: {},
      metadata: {},
      networkRequests: [], // Capture all network requests for tracker detection
      thirdPartyDomains: new Set(), // Track third-party connections
      trackers: [], // Detected trackers from network analysis
      crawlStats: {
        pagesScanned: 0,
        pagesSkipped: 0,
        pagesFailed: 0,
        totalLinksFound: 0,
      },
    };
    
    // Set up network request interception for tracker detection
    const baseDomainForTracking = baseDomain;
    page.on('request', (request) => {
      try {
        const requestUrl = request.url();
        const requestDomain = new URL(requestUrl).hostname;
        
        // Check if it's a third-party request
        if (!this.isSameDomain(requestDomain, baseDomainForTracking)) {
          scanData.thirdPartyDomains.add(requestDomain);
          
          // Check against tracker database
          const trackerMatch = trackerDatabase.matchDomain(requestDomain);
          if (trackerMatch && trackerMatch.matched) {
            const existingTracker = scanData.trackers.find(t => t.domain === trackerMatch.domain);
            if (!existingTracker) {
              scanData.trackers.push({
                domain: trackerMatch.domain,
                category: trackerMatch.category,
                description: trackerMatch.description,
                url: requestUrl,
                resourceType: request.resourceType(),
              });
            }
          }
          
          // Also check the full URL for script patterns
          const scriptMatch = trackerDatabase.matchScript(requestUrl);
          if (scriptMatch && scriptMatch.matched) {
            const existingScript = scanData.trackers.find(t => t.name === scriptMatch.name);
            if (!existingScript) {
              scanData.trackers.push({
                name: scriptMatch.name,
                category: scriptMatch.category,
                severity: scriptMatch.severity,
                url: requestUrl,
                resourceType: request.resourceType(),
              });
            }
          }
        }
        
        // Store network request for analysis
        scanData.networkRequests.push({
          url: requestUrl,
          resourceType: request.resourceType(),
          method: request.method(),
        });
      } catch (err) {
        // Ignore invalid URLs
      }
    });

    // Track visited URLs (normalized - without fragments and query params for deduplication)
    const visited = new Set();
    const toVisit = [{ url, depth: 0 }];
    const startTime = Date.now();

    try {
      // Navigate to homepage first with retry logic
      let response;
      const maxRetries = 3;
      let retryCount = 0;
      let lastError = null;

      while (retryCount < maxRetries) {
        try {
          response = await page.goto(url, { 
            waitUntil: 'domcontentloaded', 
            timeout: 60000
          });
          break; // Success, exit retry loop
        } catch (error) {
          lastError = error;
          retryCount++;
          
          // Check if it's an HTTP/2 protocol error - try creating a fresh context/page
          if (error.message.includes('ERR_HTTP2_PROTOCOL_ERROR') && retryCount === 1) {
            console.log(`HTTP/2 protocol error detected, creating fresh browser context...`);
            try {
              await context.close();
              context = await this.browser.newContext({
                userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                viewport: { width: 1920, height: 1080 },
                navigationTimeout: 60000,
                ignoreHTTPSErrors: true,
                extraHTTPHeaders: {
                  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                  'Accept-Language': 'en-US,en;q=0.5',
                  'Accept-Encoding': 'gzip, deflate',
                  'Connection': 'keep-alive',
                  'Upgrade-Insecure-Requests': '1',
                },
              });
              page = await context.newPage();
              page.setDefaultTimeout(60000);
              page.setDefaultNavigationTimeout(60000);
              console.log(`Fresh context created, retrying navigation...`);
              await new Promise(resolve => setTimeout(resolve, 2000));
              continue;
            } catch (contextError) {
              console.error(`Failed to create fresh context: ${contextError.message}`);
            }
          }
          
          // Check if it's a network/protocol error that might be retryable
          const isRetryableError = error.message.includes('ERR_HTTP2_PROTOCOL_ERROR') ||
                                   error.message.includes('net::ERR_') ||
                                   error.message.includes('timeout');
          
          if (isRetryableError && retryCount < maxRetries) {
            console.log(`Navigation attempt ${retryCount} failed for ${url}, retrying... (${error.message})`);
            // Wait before retry (exponential backoff)
            await new Promise(resolve => setTimeout(resolve, 2000 * retryCount));
            continue;
          }
          
          // Try with 'load' wait strategy as fallback
          try {
            console.log(`domcontentloaded failed, trying load for ${url}`);
            response = await page.goto(url, { 
              waitUntil: 'load', 
              timeout: 60000 
            });
            break; // Success with load strategy
          } catch (loadError) {
            lastError = loadError;
            if (retryCount < maxRetries) {
              console.log(`Load strategy also failed, retrying... (${loadError.message})`);
              await new Promise(resolve => setTimeout(resolve, 2000 * retryCount));
              retryCount++;
              continue;
            }
            // If we've exhausted retries, throw the error
            throw new Error(`Failed to navigate to ${url} after ${maxRetries} attempts: ${lastError.message}`);
          }
        }
      }
      
      if (!response && lastError) {
        throw lastError;
      }
      
      if (response) {
        scanData.headers = response.headers();
      }
      
      // Wait for dynamic content (SPA support)
      if (waitForNetworkIdle) {
        try {
          await page.waitForLoadState('networkidle', { timeout: 10000 });
        } catch (error) {
          // Fallback to timeout if networkidle doesn't resolve
          await page.waitForTimeout(2000);
        }
      } else {
        await page.waitForTimeout(2000);
      }

      // Extract homepage data with accessibility analysis
      const homepageData = await this.extractPageData(page, url, { runAccessibilityAnalysis });
      const normalizedHomepage = this.normalizeUrl(url);
      visited.add(normalizedHomepage);
      scanData.pages[normalizedHomepage] = homepageData;
      scanData.crawlStats.pagesScanned++;

      // Extract initial links from homepage
      const initialLinks = this.extractInternalLinks(homepageData.links, baseUrl);
      for (const link of initialLinks) {
        const normalized = this.normalizeUrl(link);
        if (!visited.has(normalized) && this.isValidUrl(link, baseDomain)) {
          toVisit.push({ url: link, depth: 1 });
        }
      }
      scanData.crawlStats.totalLinksFound += initialLinks.length;

      console.log(`Starting crawl: ${url}, found ${initialLinks.length} initial links`);

      // Breadth-first crawl
      while (toVisit.length > 0 && scanData.crawlStats.pagesScanned < maxPages) {
        // Check timeout
        if (Date.now() - startTime > maxCrawlTime) {
          console.log(`Crawl timeout reached after ${maxCrawlTime / 1000}s`);
          break;
        }

        const { url: currentUrl, depth } = toVisit.shift();
        const normalized = this.normalizeUrl(currentUrl);

        // Skip if already visited or too deep
        if (visited.has(normalized) || depth > maxDepth) {
          scanData.crawlStats.pagesSkipped++;
          continue;
        }

        visited.add(normalized);

        try {
          // Navigate to page with retry logic
          let pageResponse = null;
          const maxPageRetries = 2;
          let pageRetryCount = 0;
          
          while (pageRetryCount < maxPageRetries && !pageResponse) {
            try {
              pageResponse = await page.goto(currentUrl, { 
                waitUntil: 'domcontentloaded', 
                timeout: 60000 
              });
            } catch (error) {
              // Check if it's a retryable error
              const isRetryableError = error.message.includes('ERR_HTTP2_PROTOCOL_ERROR') ||
                                       error.message.includes('net::ERR_') ||
                                       error.message.includes('timeout');
              
              if (isRetryableError && pageRetryCount < maxPageRetries - 1) {
                pageRetryCount++;
                await new Promise(resolve => setTimeout(resolve, 1000 * pageRetryCount));
                continue;
              }
              
              // Try with 'load' as fallback
              try {
                pageResponse = await page.goto(currentUrl, { 
                  waitUntil: 'load', 
                  timeout: 60000 
                });
              } catch (loadError) {
                // If both strategies fail, skip this page
                throw new Error(`Failed to load ${currentUrl}: ${loadError.message}`);
              }
            }
          }
          
          // Wait for dynamic content (SPA support)
          if (waitForNetworkIdle) {
            try {
              await page.waitForLoadState('networkidle', { timeout: 10000 });
            } catch (error) {
              await page.waitForTimeout(2000);
            }
          } else {
            await page.waitForTimeout(2000);
          }

          // Extract page data with accessibility analysis
          const pageData = await this.extractPageData(page, currentUrl, { runAccessibilityAnalysis });
          scanData.pages[normalized] = pageData;
          scanData.crawlStats.pagesScanned++;

          // Extract links from this page
          const internalLinks = this.extractInternalLinks(pageData.links, baseUrl);
          scanData.crawlStats.totalLinksFound += internalLinks.length;

          // Add new links to queue (only if depth allows)
          if (depth < maxDepth) {
            for (const link of internalLinks) {
              const linkNormalized = this.normalizeUrl(link);
              if (!visited.has(linkNormalized) && this.isValidUrl(link, baseDomain)) {
                // Check if already in queue
                const alreadyQueued = toVisit.some(item => this.normalizeUrl(item.url) === linkNormalized);
                if (!alreadyQueued) {
                  toVisit.push({ url: link, depth: depth + 1 });
                }
              }
            }
          }

          // Log progress every 10 pages
          if (scanData.crawlStats.pagesScanned % 10 === 0) {
            console.log(`Crawled ${scanData.crawlStats.pagesScanned} pages, ${toVisit.length} in queue`);
          }

        } catch (error) {
          console.error(`Failed to crawl ${currentUrl}:`, error.message);
          scanData.crawlStats.pagesFailed++;
          
          // If it's a critical error (like HTTP2 protocol error on homepage), we might want to stop
          // But for individual pages, we continue
          if (currentUrl === url && error.message.includes('ERR_HTTP2_PROTOCOL_ERROR')) {
            // This is the homepage failing - this is more serious
            console.error(`Critical error: Failed to load homepage ${url}. Scan cannot continue.`);
            throw new Error(`Failed to load homepage: ${error.message}. The website may be blocking automated requests or experiencing network issues.`);
          }
          
          // Continue with other pages even if one fails
        }
      }

      // Extract cookies from all pages
      const cookies = await context.cookies();
      scanData.cookies = cookies;
      
      // Classify all cookies for privacy analysis
      const siteDomain = baseDomain;
      scanData.cookieAnalysis = this.cookieClassifier.classifyAll(cookies, siteDomain);
      
      // Analyze all scripts for trackers
      const allScripts = [];
      for (const pageKey in scanData.pages) {
        const page = scanData.pages[pageKey];
        if (page.scripts) {
          allScripts.push(...page.scripts);
        }
      }
      scanData.scriptAnalysis = trackerDatabase.analyzeScripts(allScripts);
      
      // Convert Sets to arrays for JSON serialization
      scanData.thirdPartyDomains = Array.from(scanData.thirdPartyDomains);
      
      console.log(`Crawl completed: ${scanData.crawlStats.pagesScanned} pages scanned, ${scanData.crawlStats.pagesFailed} failed, ${scanData.crawlStats.pagesSkipped} skipped`);
      console.log(`Trackers detected: ${scanData.trackers.length}, Third-party domains: ${scanData.thirdPartyDomains.length}, Cookies: ${scanData.cookies.length}`);

    } catch (error) {
      console.error('Scan error:', error);
      throw error;
    } finally {
      if (context) {
        try {
          await context.close();
        } catch (closeError) {
          console.error('Error closing context:', closeError);
        }
      }
    }

    return scanData;
  }

  async extractPageData(page, url, options = {}) {
    const { runAccessibilityAnalysis = true } = options;
    
    const html = await page.content();
    const $ = cheerio.load(html);
    
    const data = {
      url,
      title: await page.title(),
      html,
      forms: [],
      images: [],
      links: [],
      scripts: [],
      headings: [],
      metadata: {},
      media: [],
      accessibility: null,
    };

    // Run axe-core accessibility analysis
    if (runAccessibilityAnalysis) {
      try {
        data.accessibility = await this.accessibilityEngine.analyze(page);
      } catch (error) {
        console.error(`Accessibility analysis failed for ${url}:`, error.message);
        data.accessibility = { error: error.message, findings: [], summary: {} };
      }
    }

    // Extract forms
    $('form').each((i, form) => {
      const formData = {
        action: $(form).attr('action') || '',
        method: $(form).attr('method') || 'get',
        inputs: [],
      };
      
      $(form).find('input, textarea, select').each((j, input) => {
        formData.inputs.push({
          type: $(input).attr('type') || $(input).prop('tagName').toLowerCase(),
          name: $(input).attr('name') || '',
          id: $(input).attr('id') || '',
          required: $(input).attr('required') !== undefined,
          label: this.findLabel($, input),
        });
      });
      
      data.forms.push(formData);
    });

    // Extract images
    $('img').each((i, img) => {
      data.images.push({
        src: $(img).attr('src') || '',
        alt: $(img).attr('alt') || null,
        title: $(img).attr('title') || null,
      });
    });

    // Extract links
    $('a[href]').each((i, link) => {
      data.links.push({
        href: $(link).attr('href') || '',
        text: $(link).text().trim(),
      });
    });

    // Extract scripts
    $('script[src]').each((i, script) => {
      data.scripts.push({
        src: $(script).attr('src') || '',
        async: $(script).attr('async') !== undefined,
        defer: $(script).attr('defer') !== undefined,
      });
    });

    // Extract headings
    $('h1, h2, h3, h4, h5, h6').each((i, heading) => {
      data.headings.push({
        level: parseInt($(heading).prop('tagName').substring(1)),
        text: $(heading).text().trim(),
      });
    });

    // Extract metadata
    data.metadata = {
      description: $('meta[name="description"]').attr('content') || '',
      language: $('html').attr('lang') || '',
      viewport: $('meta[name="viewport"]').attr('content') || '',
    };

    // Check for privacy policy link
    const privacyLinks = data.links.filter(link => 
      link.href.toLowerCase().includes('privacy') || 
      link.text.toLowerCase().includes('privacy')
    );
    data.hasPrivacyLink = privacyLinks.length > 0;

    // Extract video elements
    $('video').each((i, video) => {
      const tracks = [];
      $(video).find('track').each((j, track) => {
        tracks.push({
          kind: $(track).attr('kind') || '',
          src: $(track).attr('src') || '',
          srclang: $(track).attr('srclang') || '',
          label: $(track).attr('label') || '',
        });
      });
      
      data.media.push({
        type: 'video',
        src: $(video).attr('src') || $(video).find('source').first().attr('src') || '',
        hasCaptions: tracks.some(t => t.kind === 'captions' || t.kind === 'subtitles'),
        hasAudioDescription: tracks.some(t => t.kind === 'descriptions'),
        tracks,
        autoplay: $(video).attr('autoplay') !== undefined,
        controls: $(video).attr('controls') !== undefined,
      });
    });

    // Extract audio elements
    $('audio').each((i, audio) => {
      data.media.push({
        type: 'audio',
        src: $(audio).attr('src') || $(audio).find('source').first().attr('src') || '',
        hasTranscript: false, // Will be checked via nearby content
        controls: $(audio).attr('controls') !== undefined,
      });
    });

    // Extract YouTube/Vimeo embeds
    $('iframe').each((i, iframe) => {
      const src = $(iframe).attr('src') || '';
      if (src.includes('youtube.com') || src.includes('youtu.be')) {
        data.media.push({
          type: 'youtube',
          src,
          hasCaptions: src.includes('cc_load_policy=1'),
        });
      } else if (src.includes('vimeo.com')) {
        data.media.push({
          type: 'vimeo',
          src,
          hasCaptions: false, // Vimeo captions are set in player settings
        });
      }
    });

    // Extract interactive elements for touch target analysis
    data.interactiveElements = [];
    $('button, a, input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"], [role="button"], [onclick]').each((i, el) => {
      data.interactiveElements.push({
        tag: $(el).prop('tagName').toLowerCase(),
        type: $(el).attr('type') || '',
        role: $(el).attr('role') || '',
        text: $(el).text().trim().substring(0, 50),
        id: $(el).attr('id') || '',
        class: $(el).attr('class') || '',
      });
    });

    return data;
  }

  findLabel($, input) {
    const id = $(input).attr('id');
    if (id) {
      const label = $(`label[for="${id}"]`).text().trim();
      if (label) return label;
    }
    
    const parentLabel = $(input).closest('label').text().trim();
    if (parentLabel) return parentLabel;
    
    const ariaLabel = $(input).attr('aria-label');
    if (ariaLabel) return ariaLabel;
    
    return null;
  }

  // Normalize URL for deduplication (remove fragments and query params)
  normalizeUrl(url) {
    try {
      const urlObj = new URL(url);
      // Remove fragment and query params for deduplication
      return `${urlObj.protocol}//${urlObj.hostname}${urlObj.pathname}`.toLowerCase();
    } catch {
      return url.toLowerCase();
    }
  }

  // Extract internal links from a page's link data
  extractInternalLinks(links, baseUrl) {
    const internalLinks = [];
    const baseDomain = baseUrl.hostname;

    for (const link of links) {
      try {
        const resolvedUrl = this.resolveUrl(link.href, baseUrl.href);
        if (resolvedUrl && this.isValidUrl(resolvedUrl, baseDomain)) {
          internalLinks.push(resolvedUrl);
        }
      } catch (error) {
        // Skip invalid URLs
        continue;
      }
    }

    return [...new Set(internalLinks)]; // Remove duplicates
  }

  // Resolve relative URLs to absolute URLs
  resolveUrl(href, baseUrl) {
    try {
      // Skip javascript:, mailto:, tel:, etc.
      if (href.startsWith('javascript:') || 
          href.startsWith('mailto:') || 
          href.startsWith('tel:') ||
          href.startsWith('#') ||
          href.trim() === '') {
        return null;
      }

      const url = new URL(href, baseUrl);
      return url.href;
    } catch {
      return null;
    }
  }

  // Check if URL is valid for crawling (same domain, http/https)
  isValidUrl(url, baseDomain) {
    try {
      const urlObj = new URL(url);
      
      // Only crawl http/https
      if (!['http:', 'https:'].includes(urlObj.protocol)) {
        return false;
      }

      // Only crawl same domain
      if (urlObj.hostname !== baseDomain && !urlObj.hostname.endsWith('.' + baseDomain)) {
        return false;
      }

      // Skip common file extensions that aren't HTML
      const path = urlObj.pathname.toLowerCase();
      const skipExtensions = ['.pdf', '.jpg', '.jpeg', '.png', '.gif', '.svg', '.css', '.js', '.json', '.xml', '.zip', '.tar', '.gz'];
      if (skipExtensions.some(ext => path.endsWith(ext))) {
        return false;
      }

      // Skip common non-page paths
      const skipPaths = ['/api/', '/ajax/', '/_next/', '/static/', '/assets/', '/images/', '/img/', '/css/', '/js/'];
      if (skipPaths.some(skipPath => path.includes(skipPath))) {
        return false;
      }

      return true;
    } catch {
      return false;
    }
  }
  
  // Check if two domains are the same (including subdomains)
  isSameDomain(domain1, domain2) {
    const d1 = domain1.toLowerCase();
    const d2 = domain2.toLowerCase();
    
    return d1 === d2 || 
           d1.endsWith('.' + d2) || 
           d2.endsWith('.' + d1);
  }
}

module.exports = WebsiteScanner;

