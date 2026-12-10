-- One row per dislike. post is the LinkedIn post URN (urn:li:share:<id> or urn:li:ugcPost:<id>);
-- voter is sha256(install id + server salt), so nothing here points to a person.
CREATE TABLE dislike (
  post       text NOT NULL,
  voter      bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post, voter)
);
