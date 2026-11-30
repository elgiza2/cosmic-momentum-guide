/** Read-only integration actions run without an approval card; anything that sends,
 *  changes or deletes data still needs the user's explicit approval. */
const READ_VERB = /(^|_)(FETCH|GET|LIST|SEARCH|READ|FIND|QUERY|LOOKUP|RETRIEVE|VIEW)(_|$)/;
const WRITE_VERB = /(^|_)(SEND|CREATE|UPDATE|DELETE|REMOVE|TRASH|MODIFY|MOVE|ADD|REPLY|FORWARD|PATCH|INSERT|DRAFT|POST|PUT|SET|ARCHIVE|MARK|UPLOAD|SHARE|INVITE|EXECUTE|RUN|CANCEL|APPROVE)(_|$)/;

export function isReadOnlyAction(toolSlug: string): boolean {
  const slug = toolSlug.trim().toUpperCase();
  return READ_VERB.test(slug) && !WRITE_VERB.test(slug);
}

/** The Composio action that lists a Gmail inbox ("summarize my latest emails"). */
export const GMAIL_FETCH_ACTION = "GMAIL_FETCH_EMAILS";
