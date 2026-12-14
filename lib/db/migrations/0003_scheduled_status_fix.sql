-- The scheduled message worker must pick up rows that are waiting to be sent.
drop index if exists scheduled_messages_due_idx;
create index if not exists scheduled_messages_due_idx on scheduled_messages (scheduled_for) where status = 'scheduled';
