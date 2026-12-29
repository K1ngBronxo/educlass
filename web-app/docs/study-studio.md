# Study studio and Connect

The web release uses the existing Next server, Convex deployment, file storage and AI providers. Deploy the schema, functions and crons along with the frontend. The server needs the existing shared secret and Convex URL. Set NEXT_PUBLIC_DISABLE_STUDY_CHAT=true at build time to pause direct messaging. Configure OWNER_EMAILS for trusted Google accounts that handle reports and approve public posts. No offline or APK changes are included.

## Access and visibility

- Students can claim an optional permanent username in onboarding or account settings. Together accepts an exact @username, QR invitation, friend code or invite link. There is no open people directory. Existing groups, private boards and class codes still work.
- Reading, media retrieval and sending check friendship and synced student age on the server. Known ages 13–17 form one band and 18+ another. The profile is self-reported and editable. These checks do not verify identity or age. The school staff verification flow is separate. Contact filtering is a limited text check. Images and video do not have automated content review.
- Review reported direct messages in the owner's account settings. Reports hide content for participants. Owners can remove a message or suspend the sender's study chat. Reports expire with the message. Blocking is available from the friend menu. Review safeguarding procedures before enabling chat for a school.
- Communities are public, including boards named for a region, school or programme. These are topic filters. Private material belongs in a class or group. The Review tab lets an owner approve or remove public submissions. Verified staff may post announcements to their own school's board. Linked guardians see recent classroom work and upcoming tasks under Family. No automatic external messages are sent.
- Study rooms belong to an existing group. Edits publish explicitly, with revision checks. The timer uses the server clock. The PDF selection references the bundled catalogue. Studio features depend on available topics, accounts and configured AI access. Exam scores, aggregate examples and career suggestions are guidance. Only the objective part counts in the practice score.

## Storage and limits

Direct chat keeps text for 30 days. Attachments and captions expire after seven days. The private Next media route checks access and proxies bytes without returning storage URLs. Photos are re-encoded as JPEG and capped at 300,000 bytes. Files are limited to 4 MB, videos to 30 seconds and audio to 60 seconds. Chat stores the file reference and metadata in Convex rows. Blob bytes use Convex file storage. Text saved deliberately in Library follows normal notes retention.

Each account can send 100 messages and up to 10 media files or 10 MB per UTC day. There is also a limit on upload attempts. The chatSpace counter caps attached files across the deployment at 256 MB. This counter excludes independent class and library files, orphan uploads awaiting cleanup and text records. Temporary storage can exceed the counter between upload and validation. Failed attachments are discarded. The existing file sweep remains a fallback for interrupted uploads.

Convex runs connect.expire every ten minutes in batches of 200, so physical deletion may lag expiry during a backlog or outage. Removal deletes both bytes and the record and updates the meter. Check the scheduled job and storage dashboard after deployment. Chat pages fetch 20 messages. Unread state lives on each friendship. Group chat and private study boards retain their previous policies.

## Testing

Run npm test, npx tsc -p convex and npm run build from web-app. Check two test accounts in Together, an attachment, a block, an expired file, owner review and the room revision conflict. For production verify both the Convex release and Next deployment. Use test data for AI and student privacy checks.
