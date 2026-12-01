ALTER TABLE submissions ADD COLUMN submission_number INTEGER;

UPDATE submissions SET submission_number = (
  SELECT COUNT(*) FROM submissions AS earlier
  WHERE earlier.contest_date = submissions.contest_date
    AND (earlier.created_at < submissions.created_at
      OR (earlier.created_at = submissions.created_at AND earlier.id <= submissions.id))
);

CREATE UNIQUE INDEX submissions_number_by_date
  ON submissions (contest_date, submission_number);
