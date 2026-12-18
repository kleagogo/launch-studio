CREATE TABLE creative_usage (
  trial text PRIMARY KEY,
  calls integer NOT NULL CHECK (calls BETWEEN 1 AND 25)
);
