import { emailForUsername, padPassword } from "./members";

type Seed = { key: string; name: string; team: string; password: string; admin: boolean };

const SEEDS: Seed[] = [
  { key: "TUCKA", name: "Tucka", team: "Hanks Heroes", password: "bbc", admin: false },
  { key: "KERLS", name: "Kerls", team: "Puma Pants", password: "kerl1952", admin: true },
  { key: "GRIFFO", name: "Griffo", team: "Puma Pants", password: "gtrain", admin: false },
  { key: "HEADO", name: "Heado", team: "Jurassic Park", password: "nedflanders", admin: false },
  { key: "ASH", name: "Ash", team: "Hanks Heroes", password: "whatsgoingoninthisworld", admin: true },
  { key: "ARAM", name: "Aram", team: "Hanks Heroes", password: "hank1986", admin: true },
  { key: "SANGA", name: "Sanga", team: "Jurassic Park", password: "messi", admin: false },
  { key: "HAWTHORN", name: "Hawthorn", team: "Jurassic Park", password: "cohunagod", admin: false },
  { key: "SKIP", name: "Skip", team: "Puma Pants", password: "shitmypants", admin: false },
  { key: "DAZ", name: "Daz", team: "Puma Pants", password: "hamsandlot", admin: false },
  { key: "CAMO", name: "Camo", team: "Hanks Heroes", password: "taffy", admin: false },
  { key: "RICHIE", name: "Richie", team: "Jurassic Park", password: "jackrussell", admin: false },
];

export async function seedClubMembers() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const created: string[] = [];
  const updated: string[] = [];

  const { data: existing } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const byEmail = new Map((existing?.users ?? []).map((user) => [user.email ?? "", user.id]));

  for (const seed of SEEDS) {
    const email = emailForUsername(seed.key);
    const password = padPassword(seed.password);
    let userId = byEmail.get(email);

    if (userId) {
      await supabaseAdmin.auth.admin.updateUserById(userId, { password, email_confirm: true });
      updated.push(seed.key);
    } else {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: seed.name, member_key: seed.key },
      });
      if (error) throw error;
      userId = data.user.id;
      created.push(seed.key);
    }

    await supabaseAdmin
      .from("profiles")
      .upsert({ id: userId, display_name: seed.name, member_key: seed.key, team: seed.team });

    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: userId, role: "member" }, { onConflict: "user_id,role" });

    if (seed.admin) {
      await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });
    } else {
      await supabaseAdmin.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
    }
  }

  return { created, updated, total: SEEDS.length };
}
