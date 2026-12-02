# CampusDesk | Student Management System 🎓

**CMPE214 university project** • C# + SQLite desktop app and a standalone responsive web app

[**Open web demo**](https://artinbaghery.github.io/Student-Management-System/) · [GitHub source](https://github.com/ArtinBaghery/Student-Management-System) · [Database schema](database/schema.sql)

> **Deployment:** The GitHub Pages link requires GitHub Pages to be enabled in repository Settings → Pages → Source: **GitHub Actions**. The workflow at `.github/workflows/pages.yml` handles deployment after that. Until setup is finished the live link may not open.

## Features

| Student | Administrator |
| --- | --- |
| Sign in with an online CampusDesk account (once configured) | View the authorized student directory |
| View personal profile | Edit student academic profile data |
| See enrolled courses and timetable | Add, edit and delete courses |
| View own grades and overview | Enroll students, assign/update grades |
| Responsive mobile and desktop dashboard | Academic overview and schedules |

### Two separate modes

- **Demo:** works right away; sample students, courses and grades are entirely fictional. Admin changes are stored only in your browser's `localStorage`. Demo login has **no authentication** and must not hold personal information.
- **Online:** uses [Supabase](https://supabase.com/) Auth, Postgres and Row Level Security (RLS). Until configured, this mode does not connect to any database. Students can see their own profile and enrollments. Only designated admins can manage records. **This is not connected to CIU SIS.**

## Enable online student accounts

1. Create your own Supabase project (separate from any real university SIS). In the **SQL Editor**, run [`database/schema.sql`](database/schema.sql).
2. In **Authentication → Providers**, set your allowed signup policy and confirm email verification. For a real student cohort, restrict invitation/registration and review eligibility, rather than allowing unrestricted public enrollment.
3. Edit [`config.js`](config.js) to set **SUPABASE_URL** (project URL) and **SUPABASE_ANON_KEY** (publishable/anon key). These are *public client settings*, protected by RLS. **Never** add a service-role/secret key, private credentials, passwords or sensitive student records to GitHub.
4. Save the changes. Open the GitHub Pages site and use **Online account**. Students register with **new CampusDesk credentials**, not their university SIS credentials. Default role: `student`. Verify email if prompted.
5. For a verified administrator, go to Supabase's SQL Editor and run a role update **privately**, replacing the placeholder with the auth user UUID:

```sql
update public.profiles
set role='admin'
where id='AUTH_USER_UUID_HERE';
```

6. As admin, create courses and enroll students. If students already registered, their profiles appear in the directory. Grade entry is 0–100.

**Important:** GitHub Pages is a static host. Supabase is a separate backend service. Without backend setup the Demo is usable, but **online accounts and cross-device shared records are not active**.

## Desktop app (C#)

The original Windows Forms + SQLite course deliverable is separate from the web frontend. Run it on Windows with .NET 8 SDK. To publish desktop code, copy the desktop project files into `desktop/` (excluding passwords, personal information, binary database samples, `bin/` and `obj/`), or use the provided archive from the original project handoff. **The desktop build has not yet been confirmed on Windows.** GitHub Pages cannot run `.exe` applications.

## Data protection and limitations

- Never upload student numbers, grades, profiles, passwords or SIS login details without explicit authority and an appropriate privacy process.
- Sample records in Demo mode are fictional.
- Browser-mode admins are not real authenticated admins. The Online mode uses server-enforced RLS and user-specific authentication.
- Test authorization, invitations, access recovery, and privacy handling before accepting real student information. This is a coursework system, not a production-ready university SIS.
- Online email shown in student profile is read-only from Supabase Auth; changing academic fields does not change the Auth email.
- All students are created as `student`; role elevation takes place server-side via a verified administrator.

## Repo layout

```text
index.html             Web dashboard and responsive design
app.js                 Demo CRUD + optional Supabase integration
config.js              Public configuration template (no secrets)
database/schema.sql    Postgres schema, triggers and RLS
.github/workflows/     Deployment workflow
README.md              Setup and presentation guide
```

## Presentation idea

Start with demo admin, manage a fictional course and grade, then sign out and enter the demo student dashboard. Explain the difference between the browser-only demo and the online protected mode. For the C# course requirement, demonstrate the **desktop** app separately.

## More projects

- [Car Logo Atlas](https://github.com/ArtinBaghery/Logo) | [Website](https://artinbaghery.github.io/Logo/cars.html)
- [MediGuide](https://github.com/ArtinBaghery/Medicine) | [Website](https://artinbaghery.github.io/Medicine/)
- [GoldAnalysis](https://github.com/ArtinBaghery/GoldAnalysis) | [Website](https://artinbaghery.github.io/GoldAnalysis/)
