-- Medi-Bridge Sample Seed Data for Supabase
-- Run after schema.sql

insert into public.clinics (id, name, area, city, address, phone, admin_user_id, admin_email, is_open)
values
  ('clinic_greenvalley', 'GreenValley Family Clinic', 'Indiranagar', 'Bengaluru', '12th Main, HAL 2nd Stage, Indiranagar, Bengaluru', '+91 80 4123 8900', 'usr_admin_gv', 'admin.greenvalley@medibridge.app', true),
  ('clinic_lotus', 'Lotus Care Polyclinic', 'Koramangala', 'Bengaluru', '80 Feet Road, 4th Block, Koramangala, Bengaluru', '+91 80 4190 7722', 'usr_admin_lotus', 'admin.lotus@medibridge.app', true)
on conflict (id) do nothing;

insert into public.profiles (id, name, email, phone, role, clinic_id)
values
  ('usr_super_1', 'Vithiyasagar (Platform Lead)', 'superadmin@medibridge.app', '+91 98400 10001', 'super_admin', null),
  ('usr_admin_gv', 'Kavya Subramanian', 'admin.greenvalley@medibridge.app', '+91 98400 20001', 'clinic_admin', 'clinic_greenvalley'),
  ('usr_admin_lotus', 'Siddharth Verma', 'admin.lotus@medibridge.app', '+91 98400 20002', 'clinic_admin', 'clinic_lotus'),
  ('usr_pat_aarav', 'Aarav Sharma', 'aarav@patient.com', '+91 98801 44510', 'patient', null),
  ('usr_pat_priya', 'Priya Menon', 'priya@patient.com', '+91 98801 44511', 'patient', null)
on conflict (id) do nothing;

insert into public.doctors (id, clinic_id, name, specialty, qualification, avg_consult_minutes, is_available)
values
  ('doc_ananya', 'clinic_greenvalley', 'Dr. Ananya Nair', 'General Physician', 'MBBS, MD (Internal Medicine)', 10, true),
  ('doc_rohan', 'clinic_greenvalley', 'Dr. Rohan Kulkarni', 'Pediatrics', 'MBBS, DCH, DNB (Pediatrics)', 12, true),
  ('doc_meera', 'clinic_lotus', 'Dr. Meera Iyer', 'Dermatology', 'MBBS, MD (Dermatology)', 10, true),
  ('doc_karthik', 'clinic_lotus', 'Dr. Karthik Rao', 'Orthopedics', 'MBBS, MS (Ortho)', 15, true)
on conflict (id) do nothing;

insert into public.tokens (id, token_code, clinic_id, doctor_id, patient_id, patient_name, patient_phone, status, queue_position, booked_at, called_at, held_at, completed_at, notes, prescription)
values
  ('tok_101', 'MB-101', 'clinic_greenvalley', 'doc_ananya', 'usr_pat_vikram', 'Vikram Desai', '+91 98801 44512', 'serving', 1, '2026-12-17T15:10:00.000Z', '2026-12-17T15:40:00.000Z', null, null, 'Persistent mild fever and throat irritation', null),
  ('tok_102', 'MB-102', 'clinic_greenvalley', 'doc_ananya', 'usr_pat_sneha', 'Sneha Iyer', '+91 98801 44513', 'waiting', 2, '2026-12-17T15:18:00.000Z', null, null, null, 'Routine blood pressure check-up', null),
  ('tok_103', 'MB-103', 'clinic_greenvalley', 'doc_ananya', 'usr_pat_aarav', 'Aarav Sharma', '+91 98801 44510', 'waiting', 3, '2026-12-17T15:25:00.000Z', null, null, null, 'Follow-up for seasonal allergies', null),
  ('tok_104', 'MB-104', 'clinic_greenvalley', 'doc_ananya', 'usr_pat_priya', 'Priya Menon', '+91 98801 44511', 'on_hold', 0, '2026-12-17T15:05:00.000Z', null, '2026-12-17T15:35:00.000Z', null, 'Stuck in traffic — arriving in 5 mins', null),
  ('tok_hist_094', 'MB-094', 'clinic_greenvalley', 'doc_ananya', 'usr_pat_aarav', 'Aarav Sharma', '+91 98801 44510', 'completed', 0, '2026-12-10T09:15:00.000Z', '2026-12-10T09:35:00.000Z', null, '2026-12-10T09:48:00.000Z', 'Viral upper respiratory infection', '{"advice":"Warm saline gargles twice daily, adequate hydration, and 2 days of rest.","medicines":["Paracetamol 500mg — 1 tab SOS","Cetirizine 10mg — 1 tab at bedtime x 5 days"],"prescribedBy":"Dr. Ananya Nair","prescribedAt":"2026-12-10T09:48:00.000Z"}'::jsonb)
on conflict (id) do nothing;
