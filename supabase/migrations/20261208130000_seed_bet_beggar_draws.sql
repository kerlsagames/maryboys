-- Eight jobs drawn from the bank of 200. Richie's is posing with the dogs.
-- The photo is what unlocks their spending. Anyone not in this draw is clear.

INSERT INTO public.bet_beggar_tasks (user_id, challenge)
SELECT p.id, v.challenge
FROM (VALUES
  ('RICHIE', $bb$Posing with the dogs. Get a photo of you posing with the dogs, lined up like a team shot.$bb$),
  ('SKIP', $bb$Kneel outside a pub with your hands out and beg the next person through the door to put a bet on for you. Photo of the beg.$bb$),
  ('TUCKA', $bb$Hold a cardboard sign that says BET BEGGAR outside a TAB. Photo, sign readable.$bb$),
  ('SANGA', $bb$Pockets turned inside out, begging a stranger to shout you a beer. Both of you in the photo if they'll stand there.$bb$),
  ('HAWTHORN', $bb$Write BET BEGGAR on your forehead and get a photo on the floor, hands together, begging the group.$bb$),
  ('ARAM', $bb$Do a lap of the pub with an empty glass, begging for coins for your next bet. Photo of the lap.$bb$),
  ('GRIFFO', $bb$Shirt inside out, on your knees, hands out, somewhere public. One photo.$bb$),
  ('HEADO', $bb$Stand beside a busker or a donation tin with your hands out, like you're on the same shift. Photo.$bb$)
) AS v(member_key, challenge)
JOIN public.profiles p ON upper(p.member_key) = v.member_key
WHERE NOT EXISTS (
  SELECT 1 FROM public.bet_beggar_tasks t
  WHERE t.user_id = p.id AND t.submitted_at IS NULL
);
