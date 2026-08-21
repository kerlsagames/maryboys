SELECT cron.unschedule(2);

SELECT cron.schedule(
  'maryboys-daily-budget-alerts',
  '0 23 * * *',
  $$
  select net.http_post(
    url:='https://project--f90bad2c-f677-4848-aa7c-6618b0bd0585.lovable.app/api/public/hooks/budget-reminders',
    headers:='{"Content-Type": "application/json", "apikey": "sb_publishable_zgub9qMLfk7pzasQs3OCSA_T4maId3J"}'::jsonb,
    body:='{}'::jsonb
  ) as request_id;
  $$
);