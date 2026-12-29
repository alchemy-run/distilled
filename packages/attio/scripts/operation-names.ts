/**
 * Names for the Attio operations, keyed by `METHOD path`. The spec gives no
 * operation an `operationId`, so each name follows the operation's own
 * `summary` ("List records" -> `listRecords`).
 *
 * Attio pairs a `PATCH` that appends multiselect values (or linked records)
 * with a `PUT` that overwrites them on the same route; the `PATCH` is
 * `update*` and the `PUT` is `replace*`.
 */
export const operationNames: Record<string, string> = {
  // Objects
  "GET /v2/objects": "listObjects",
  "POST /v2/objects": "createObject",
  "GET /v2/objects/{object}": "getObject",
  "PATCH /v2/objects/{object}": "updateObject",
  "DELETE /v2/objects/{object}": "deleteObject",

  // Views
  "GET /v2/objects/{object}/views": "listObjectViews",
  "POST /v2/objects/{object}/views": "createObjectView",
  "GET /v2/objects/{object}/views/{view_id}": "getObjectView",
  "DELETE /v2/objects/{object}/views/{view_id}": "deleteObjectView",
  "PATCH /v2/objects/{object}/views/{view_id}": "updateObjectView",

  // Activities
  "GET /v2/activities": "listActivities",
  "POST /v2/activities": "createActivity",
  "GET /v2/activities/{activity}": "getActivity",
  "PATCH /v2/activities/{activity}": "updateActivity",
  "DELETE /v2/activities/{activity}": "deleteActivity",

  // Attributes
  "GET /v2/{target}/{identifier}/attributes": "listAttributes",
  "POST /v2/{target}/{identifier}/attributes": "createAttribute",
  "GET /v2/{target}/{identifier}/attributes/{attribute}": "getAttribute",
  "PATCH /v2/{target}/{identifier}/attributes/{attribute}": "updateAttribute",
  "GET /v2/{target}/{identifier}/attributes/{attribute}/options": "listSelectOptions",
  "POST /v2/{target}/{identifier}/attributes/{attribute}/options": "createSelectOption",
  "PATCH /v2/{target}/{identifier}/attributes/{attribute}/options/{option}": "updateSelectOption",
  "GET /v2/{target}/{identifier}/attributes/{attribute}/statuses": "listStatuses",
  "POST /v2/{target}/{identifier}/attributes/{attribute}/statuses": "createStatus",
  "PATCH /v2/{target}/{identifier}/attributes/{attribute}/statuses/{status}": "updateStatus",

  // Records
  "POST /v2/objects/{object}/records/query": "listRecords",
  "POST /v2/objects/{object}/records": "createRecord",
  "PUT /v2/objects/{object}/records": "upsertRecord",
  "GET /v2/objects/{object}/records/{record_id}": "getRecord",
  "PATCH /v2/objects/{object}/records/{record_id}": "updateRecord",
  "PUT /v2/objects/{object}/records/{record_id}": "replaceRecord",
  "DELETE /v2/objects/{object}/records/{record_id}": "deleteRecord",
  "POST /v2/objects/{object}/records/merge": "mergeRecords",
  "GET /v2/objects/{object}/records/{record_id}/attributes/{attribute}/values":
    "listRecordAttributeValues",
  "PUT /v2/objects/{object}/records/{record_id}/attributes/{attribute}/values":
    "writeRecordAttributeValues",
  "GET /v2/objects/{object}/records/{record_id}/entries": "listRecordEntries",
  "POST /v2/objects/records/search": "searchRecords",

  // Activity records
  "POST /v2/activities/{activity}/records/query": "listActivityRecords",
  "POST /v2/activities/{activity}/records": "createActivityRecord",
  "PUT /v2/activities/{activity}/records": "upsertActivityRecord",
  "GET /v2/activities/{activity}/records/{record_id}": "getActivityRecord",
  "PATCH /v2/activities/{activity}/records/{record_id}": "updateActivityRecord",
  "PUT /v2/activities/{activity}/records/{record_id}": "replaceActivityRecord",
  "DELETE /v2/activities/{activity}/records/{record_id}": "deleteActivityRecord",

  // SQL
  "POST /v2/sql": "querySql",

  // Lists
  "GET /v2/lists": "listLists",
  "POST /v2/lists": "createList",
  "GET /v2/lists/{list}": "getList",
  "PATCH /v2/lists/{list}": "updateList",

  // Views
  "GET /v2/lists/{list}/views": "listListViews",
  "POST /v2/lists/{list}/views": "createListView",
  "GET /v2/lists/{list}/views/{view_id}": "getListView",
  "DELETE /v2/lists/{list}/views/{view_id}": "deleteListView",
  "PATCH /v2/lists/{list}/views/{view_id}": "updateListView",

  // Entries
  "POST /v2/lists/{list}/entries/query": "listListEntries",
  "POST /v2/lists/{list}/entries": "createListEntry",
  "PUT /v2/lists/{list}/entries": "upsertListEntry",
  "GET /v2/lists/{list}/entries/{entry_id}": "getListEntry",
  "PATCH /v2/lists/{list}/entries/{entry_id}": "updateListEntry",
  "PUT /v2/lists/{list}/entries/{entry_id}": "replaceListEntry",
  "DELETE /v2/lists/{list}/entries/{entry_id}": "deleteListEntry",
  "GET /v2/lists/{list}/entries/{entry_id}/attributes/{attribute}/values":
    "listListEntryAttributeValues",
  "PUT /v2/lists/{list}/entries/{entry_id}/attributes/{attribute}/values":
    "writeListEntryAttributeValues",

  // Workspace members
  "GET /v2/workspace_members": "listWorkspaceMembers",
  "GET /v2/workspace_members/{workspace_member_id}": "getWorkspaceMember",

  // Notes
  "GET /v2/notes": "listNotes",
  "POST /v2/notes": "createNote",
  "GET /v2/notes/{note_id}": "getNote",
  "PATCH /v2/notes/{note_id}": "updateNote",
  "DELETE /v2/notes/{note_id}": "deleteNote",

  // Tasks
  "GET /v2/tasks": "listTasks",
  "POST /v2/tasks": "createTask",
  "GET /v2/tasks/{task_id}": "getTask",
  "PATCH /v2/tasks/{task_id}": "updateTask",
  "DELETE /v2/tasks/{task_id}": "deleteTask",

  // Threads
  "GET /v2/threads": "listThreads",
  "GET /v2/threads/{thread_id}": "getThread",

  // Comments
  "POST /v2/comments": "createComment",
  "GET /v2/comments/{comment_id}": "getComment",
  "DELETE /v2/comments/{comment_id}": "deleteComment",

  // Emails
  "GET /v2/emails": "listEmails",

  // Sequences
  "POST /v2/sequences/unsubscribed_emails": "addEmailsToUnsubscribeList",

  // Workspace blocklist
  "GET /v2/workspace_blocklist_addresses": "listWorkspaceBlocklistAddresses",
  "PUT /v2/workspace_blocklist_addresses": "upsertWorkspaceBlocklistAddresses",
  "DELETE /v2/workspace_blocklist_addresses/{address}": "deleteWorkspaceBlocklistAddress",

  // Meetings
  "GET /v2/meetings": "listMeetings",
  "POST /v2/meetings": "createMeeting",
  "GET /v2/meetings/{meeting_id}": "getMeeting",
  "PATCH /v2/meetings/{meeting_id}": "updateMeeting",
  "PUT /v2/meetings/{meeting_id}": "replaceMeeting",
  "DELETE /v2/meetings/{meeting_id}": "deleteMeeting",

  // Call recordings
  "GET /v2/meetings/{meeting_id}/call_recordings": "listCallRecordings",
  "POST /v2/meetings/{meeting_id}/call_recordings": "createCallRecording",
  "GET /v2/meetings/{meeting_id}/call_recordings/{call_recording_id}": "getCallRecording",
  "DELETE /v2/meetings/{meeting_id}/call_recordings/{call_recording_id}": "deleteCallRecording",

  // Transcripts
  "GET /v2/meetings/{meeting_id}/call_recordings/{call_recording_id}/transcript":
    "getCallTranscript",

  // Files
  "GET /v2/files": "listFiles",
  "POST /v2/files": "createFolder",
  "POST /v2/files/upload": "uploadFile",
  "GET /v2/files/{file_id}": "getFile",
  "DELETE /v2/files/{file_id}": "deleteFile",
  "GET /v2/files/{file_id}/download": "downloadFile",

  // Webhooks
  "GET /v2/webhooks": "listWebhooks",
  "POST /v2/webhooks": "createWebhook",
  "GET /v2/webhooks/{webhook_id}": "getWebhook",
  "PATCH /v2/webhooks/{webhook_id}": "updateWebhook",
  "DELETE /v2/webhooks/{webhook_id}": "deleteWebhook",

  // Meta
  "GET /v2/self": "getSelf",
};
