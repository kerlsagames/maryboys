UPDATE public.profiles SET avatar_url = v.url
FROM (VALUES
  ('ARAM','/__l5e/assets-v1/38e0d08c-b756-4a11-9177-647e85bd63e2/aram.jpg'),
  ('ASH','/__l5e/assets-v1/78d53f70-f2ee-45e2-b6c6-7adf415344a7/ash.png'),
  ('CAMO','/__l5e/assets-v1/4070605b-7018-4799-9fe4-94a95887cd16/camo.png'),
  ('DAZ','/__l5e/assets-v1/4d284bbf-2770-4359-8499-71b109c40eea/daz.png'),
  ('GRIFFO','/__l5e/assets-v1/2fc6ee4e-242d-4340-86ba-62c7ce5f42d2/griffo.png'),
  ('HAWTHORN','/__l5e/assets-v1/06004509-c243-495d-be8f-2d49d7d820b9/hawthorn.png'),
  ('HEADO','/__l5e/assets-v1/84cb3200-c977-43ef-b9a1-673b8a12f0fc/heado.png'),
  ('KERLS','/__l5e/assets-v1/19c77459-8174-4de3-b568-9728d0075005/kerls.png'),
  ('RICHIE','/__l5e/assets-v1/d14a42ca-853b-42a8-ae6d-0b9343e632de/richie.png'),
  ('SANGA','/__l5e/assets-v1/3e28dd4f-96c1-4ee3-ac45-cd7038149eda/sanga.jpg'),
  ('SKIP','/__l5e/assets-v1/10ae7a03-c145-470f-9265-49e57dac2da2/skip.png'),
  ('TUCKA','/__l5e/assets-v1/9e037c6a-cab5-4591-a987-a3e515b89b65/tucka.png')
) AS v(member_key, url)
WHERE public.profiles.member_key = v.member_key;