const Queue = require('bull');
require('dotenv').config();

// Check if queue is enabled
const USE_QUEUE = process.env.USE_SCAN_QUEUE === 'true';

// Lazy-initialized queue instance
let scanQueue = null;

/**
 * Get or create the scan queue (lazy initialization)
 * Only connects to Redis when actually needed and enabled
 */
function getQueue() {
  if (!USE_QUEUE) {
    return null;
  }
  
  if (!scanQueue) {
    const redisConfig = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD || undefined,
      maxRetriesPerRequest: 3,
    };

    scanQueue = new Queue('scans', {
      redis: redisConfig,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    });

    // Queue events for logging
    scanQueue.on('error', (error) => {
      console.error('Queue error:', error.message);
    });

    scanQueue.on('waiting', (jobId) => {
      console.log(`Job ${jobId} is waiting`);
    });

    scanQueue.on('active', (job) => {
      console.log(`Job ${job.id} has started processing`);
    });

    scanQueue.on('completed', (job) => {
      console.log(`Job ${job.id} completed`);
    });

    scanQueue.on('failed', (job, err) => {
      console.error(`Job ${job.id} failed:`, err.message);
    });

    scanQueue.on('stalled', (job) => {
      console.warn(`Job ${job.id} has stalled`);
    });

    console.log('✅ Scan queue initialized (Redis connection)');
  }
  
  return scanQueue;
}

/**
 * Add a scan job to the queue
 */
async function addScanJob(scanData, options = {}) {
  const queue = getQueue();
  if (!queue) {
    throw new Error('Scan queue is not enabled');
  }
  
  const job = await queue.add('scan', scanData, {
    ...options,
    jobId: scanData.scanId,
  });
  
  console.log(`Scan job ${job.id} added to queue for ${scanData.url}`);
  return job;
}

/**
 * Get job status by scan ID
 */
async function getJobStatus(scanId) {
  const queue = getQueue();
  if (!queue) {
    return null;
  }
  
  const job = await queue.getJob(scanId);
  
  if (!job) {
    return null;
  }
  
  const state = await job.getState();
  const progress = job.progress();
  
  return {
    id: job.id,
    state,
    progress,
    data: job.data,
    attemptsMade: job.attemptsMade,
    failedReason: job.failedReason,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn,
  };
}

/**
 * Get queue statistics
 */
async function getQueueStats() {
  const queue = getQueue();
  if (!queue) {
    return { enabled: false };
  }
  
  const [waiting, active, completed, failed, delayed] = await Promise.all([
    queue.getWaitingCount(),
    queue.getActiveCount(),
    queue.getCompletedCount(),
    queue.getFailedCount(),
    queue.getDelayedCount(),
  ]);
  
  return {
    enabled: true,
    waiting,
    active,
    completed,
    failed,
    delayed,
    total: waiting + active + delayed,
  };
}

/**
 * Retry a failed job
 */
async function retryJob(scanId) {
  const queue = getQueue();
  if (!queue) {
    throw new Error('Scan queue is not enabled');
  }
  
  const job = await queue.getJob(scanId);
  
  if (!job) {
    throw new Error('Job not found');
  }
  
  const state = await job.getState();
  if (state !== 'failed') {
    throw new Error('Can only retry failed jobs');
  }
  
  await job.retry();
  return true;
}

/**
 * Cancel/remove a job
 */
async function cancelJob(scanId) {
  const queue = getQueue();
  if (!queue) {
    throw new Error('Scan queue is not enabled');
  }
  
  const job = await queue.getJob(scanId);
  
  if (!job) {
    throw new Error('Job not found');
  }
  
  await job.remove();
  return true;
}

/**
 * Pause the queue
 */
async function pauseQueue() {
  const queue = getQueue();
  if (queue) {
    await queue.pause();
    console.log('Scan queue paused');
  }
}

/**
 * Resume the queue
 */
async function resumeQueue() {
  const queue = getQueue();
  if (queue) {
    await queue.resume();
    console.log('Scan queue resumed');
  }
}

/**
 * Clean old jobs
 */
async function cleanOldJobs(gracePeriod = 24 * 60 * 60 * 1000, status = 'completed') {
  const queue = getQueue();
  if (!queue) {
    return 0;
  }
  
  const cleaned = await queue.clean(gracePeriod, status);
  console.log(`Cleaned ${cleaned.length} ${status} jobs`);
  return cleaned.length;
}

/**
 * Close the queue connection
 */
async function closeQueue() {
  if (scanQueue) {
    await scanQueue.close();
    scanQueue = null;
    console.log('Scan queue closed');
  }
}

/**
 * Check if queue is enabled
 */
function isQueueEnabled() {
  return USE_QUEUE;
}

// Log queue status on load
if (USE_QUEUE) {
  console.log('ℹ️  Scan queue enabled (will connect to Redis when needed)');
} else {
  console.log('ℹ️  Scan queue disabled (USE_SCAN_QUEUE !== "true")');
}

module.exports = {
  getQueue,
  addScanJob,
  getJobStatus,
  getQueueStats,
  retryJob,
  cancelJob,
  pauseQueue,
  resumeQueue,
  cleanOldJobs,
  closeQueue,
  isQueueEnabled,
};
