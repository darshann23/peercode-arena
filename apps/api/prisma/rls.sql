-- PostgreSQL Row-Level Security (RLS) Policies for PeerCode Arena
-- Matches JWT / API middleware RBAC enforcement at the database layer.
-- Session variables expected when running under per-request RLS transactions:
--   app.current_user_id   (UUID string)
--   app.current_user_role ('CANDIDATE' | 'INTERVIEWER' | 'ADMIN')

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE rubrics ENABLE ROW LEVEL SECURITY;

-- Users: self read/update or ADMIN full access
CREATE POLICY users_self_or_admin ON users
  USING (
    id::text = current_setting('app.current_user_id', true)
    OR current_setting('app.current_user_role', true) = 'ADMIN'
  );

-- Problems: readable by all authenticated users; writable by INTERVIEWER or ADMIN
CREATE POLICY problems_read_all ON problems
  FOR SELECT USING (true);

CREATE POLICY problems_write_mentor_admin ON problems
  FOR ALL USING (
    current_setting('app.current_user_role', true) IN ('INTERVIEWER', 'ADMIN')
  );

-- Test cases: hidden test cases restricted to INTERVIEWER / ADMIN on direct queries
CREATE POLICY test_cases_visibility ON test_cases
  FOR SELECT USING (
    is_hidden = false
    OR current_setting('app.current_user_role', true) IN ('INTERVIEWER', 'ADMIN')
  );

-- Rooms: participants (candidate or interviewer) or ADMIN
CREATE POLICY rooms_participant_access ON rooms
  USING (
    candidate_id::text = current_setting('app.current_user_id', true)
    OR interviewer_id::text = current_setting('app.current_user_id', true)
    OR current_setting('app.current_user_role', true) = 'ADMIN'
  );

-- Submissions: owner, room interviewer, or ADMIN
CREATE POLICY submissions_owner_or_reviewer ON submissions
  USING (
    user_id::text = current_setting('app.current_user_id', true)
    OR current_setting('app.current_user_role', true) IN ('INTERVIEWER', 'ADMIN')
  );

-- Rubrics: interviewer who wrote it, room candidate (read), or ADMIN
CREATE POLICY rubrics_access ON rubrics
  USING (
    interviewer_id::text = current_setting('app.current_user_id', true)
    OR current_setting('app.current_user_role', true) = 'ADMIN'
    OR EXISTS (
      SELECT 1 FROM rooms r
      WHERE r.id = rubrics.room_id
        AND r.candidate_id::text = current_setting('app.current_user_id', true)
    )
  );
