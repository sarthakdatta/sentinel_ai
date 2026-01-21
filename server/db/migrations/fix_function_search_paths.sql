-- Fix Function Search Path Warnings
-- Sets explicit search_path to prevent security issues

-- Fix check_onboarding_complete function
CREATE OR REPLACE FUNCTION check_onboarding_complete()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.step >= 6 THEN
    UPDATE public.users 
    SET onboarding_completed_at = CURRENT_TIMESTAMP,
        onboarding_step = 6
    WHERE id = NEW.user_id AND onboarding_completed_at IS NULL;
  ELSE
    UPDATE public.users 
    SET onboarding_step = NEW.step
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

-- Fix create_team_for_agency_subscription function
CREATE OR REPLACE FUNCTION create_team_for_agency_subscription()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql AS $$
BEGIN
  -- When a subscription upgrades to agency plan, create a team if the user doesn't have one
  IF NEW.plan = 'agency' AND NOT EXISTS (
    SELECT 1 FROM public.teams WHERE owner_id = NEW.user_id
  ) THEN
    INSERT INTO public.teams (name, owner_id, plan)
    VALUES (
      (SELECT CONCAT(COALESCE(u.name, 'My'), '''s Team') FROM public.users u WHERE u.id = NEW.user_id),
      NEW.user_id, 
      'agency'
    );
  END IF;
  RETURN NEW;
END;
$$;

-- Fix update_webhook_timestamp function
CREATE OR REPLACE FUNCTION update_webhook_timestamp()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$;

-- Fix increment_webhook_failure function
CREATE OR REPLACE FUNCTION increment_webhook_failure()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = ''
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.success = FALSE THEN
    UPDATE public.webhooks 
    SET failure_count = failure_count + 1
    WHERE id = NEW.webhook_id;
    
    -- Disable webhook after 10 consecutive failures
    UPDATE public.webhooks 
    SET enabled = FALSE 
    WHERE id = NEW.webhook_id AND failure_count >= 10;
  ELSE
    -- Reset failure count on success
    UPDATE public.webhooks 
    SET failure_count = 0, last_triggered_at = CURRENT_TIMESTAMP
    WHERE id = NEW.webhook_id;
  END IF;
  RETURN NEW;
END;
$$;
