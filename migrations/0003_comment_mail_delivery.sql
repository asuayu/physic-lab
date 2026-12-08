-- Old rows default to off; the feature never backfills existing comments.
ALTER TABLE comments ADD COLUMN mail_state TEXT NOT NULL DEFAULT 'off'
    CHECK (mail_state IN ('off', 'pending', 'sending', 'sent', 'failed', 'uncertain'));
ALTER TABLE comments ADD COLUMN mail_message_id TEXT;
CREATE INDEX idx_comments_mail_pending ON comments(id)
    WHERE mail_state = 'pending' AND status = 'visible';
