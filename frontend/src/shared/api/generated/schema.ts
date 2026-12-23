// This file is generated, do not edit.
// Source: api/openapi/public.json

export interface paths {
    "/api/v1/admin/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List local accounts */
        get: operations["listLocalUsers"];
        put?: never;
        /** Create a local account with a temporary password */
        post: operations["createLocalUser"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/users/{id}/reset-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Require a new password and end all sessions of the person */
        post: operations["resetLocalPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Sign in with a local account */
        post: operations["logInLocally"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/options": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return the enabled login methods */
        get: operations["getLoginOptions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/files/{fileId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Download a stored attachment */
        get: operations["downloadFile"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return the authenticated person */
        get: operations["getMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/change-password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Change the local password of the caller */
        post: operations["changeMyPassword"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the sessions of the authenticated person */
        get: operations["listMySessions"];
        put?: never;
        post?: never;
        /** End every other session of the authenticated person */
        delete: operations["revokeMyOtherSessions"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/sessions/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** End one session of the authenticated person */
        delete: operations["revokeMySession"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/tokens": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the API tokens of the authenticated person */
        get: operations["listApiTokens"];
        put?: never;
        /** Create an API token and return its full value once */
        post: operations["createApiToken"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/tokens/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Revoke one API token of the authenticated person */
        delete: operations["revokeApiToken"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/note-lists": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the note lists of the authenticated person */
        get: operations["getNoteLists"];
        put?: never;
        /** Create a note list of the authenticated person */
        post: operations["createNoteList"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/note-lists/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return one note list of the authenticated person */
        get: operations["getNoteList"];
        /** Rename one note list of the authenticated person */
        put: operations["updateNoteList"];
        post?: never;
        /** Delete an empty note list of the authenticated person */
        delete: operations["deleteNoteList"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/note-lists/{id}/position": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Move one note list of the authenticated person */
        put: operations["moveNoteList"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the notes of the authenticated person */
        get: operations["listNotes"];
        put?: never;
        /** Create a note of the authenticated person */
        post: operations["createNote"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notes/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read one note of the authenticated person */
        get: operations["getNote"];
        /** Replace the title, content and tags of one note; the list stays */
        put: operations["updateNote"];
        post?: never;
        /** Delete one note of the authenticated person */
        delete: operations["deleteNote"];
        options?: never;
        head?: never;
        /** Pin, unpin, archive or restore one note; the body sets exactly one flag */
        patch: operations["patchNoteFlags"];
        trace?: never;
    };
    "/api/v1/notes/{id}/append": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Append a fragment to one note; a repeated request never duplicates the text */
        post: operations["appendNote"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notes/{id}/attachments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the attachments of a note */
        get: operations["listNoteAttachments"];
        put?: never;
        /** Attach a file to a note of the authenticated person */
        post: operations["uploadNoteAttachment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notes/{id}/attachments/{fileId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Detach a file from a note */
        delete: operations["deleteNoteAttachment"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notes/{id}/list": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Move one note to a note list or the Inbox */
        put: operations["moveNoteToList"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notification-settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return the Pushover settings of the authenticated person */
        get: operations["getNotificationSettings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notification-settings/pushover": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Store the Pushover keys of the authenticated person */
        put: operations["setPushoverSettings"];
        post?: never;
        /** Remove the Pushover keys of the authenticated person */
        delete: operations["deletePushoverSettings"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notification-settings/pushover/test": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Send one Pushover test message to the authenticated person */
        post: operations["testPushover"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payment-methods": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the payment methods of the authenticated person */
        get: operations["getPaymentMethods"];
        put?: never;
        /** Create a payment method of the authenticated person */
        post: operations["createPaymentMethod"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payment-methods/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return one payment method of the authenticated person */
        get: operations["getPaymentMethod"];
        /** Replace one payment method of the authenticated person */
        put: operations["updatePaymentMethod"];
        post?: never;
        /** Delete one payment method of the authenticated person */
        delete: operations["deletePaymentMethod"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/dashboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the month view of the payments */
        get: operations["getPaymentDashboard"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/occurrences": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Add a one-off payment of the authenticated person */
        post: operations["createPaymentOccurrence"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/occurrences/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read one payment with everything its details and settle dialog show */
        get: operations["getPaymentOccurrence"];
        /** Correct the amount, currency, due date and note of one payment */
        put: operations["correctPaymentOccurrence"];
        post?: never;
        /** Delete one one-off payment of the authenticated person */
        delete: operations["deletePaymentOccurrence"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/occurrences/{id}/attachments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the files of a payment */
        get: operations["listPaymentOccurrenceAttachments"];
        put?: never;
        /** Attach a file to a payment */
        post: operations["uploadPaymentOccurrenceAttachment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/occurrences/{id}/attachments/{fileId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Detach a file from a payment */
        delete: operations["deletePaymentOccurrenceAttachment"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/occurrences/{id}/reminder": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Set "remind me later" on an open payment */
        put: operations["remindPaymentOccurrence"];
        post?: never;
        /** Remove "remind me later" from a payment */
        delete: operations["cancelPaymentOccurrenceReminder"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/occurrences/{id}/reopen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Open a paid or skipped payment again */
        post: operations["reopenPaymentOccurrence"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/occurrences/{id}/settle": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Settle one payment by hand as paid or skipped */
        post: operations["settlePaymentOccurrence"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/services": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the payment services of the authenticated person */
        get: operations["getPaymentServices"];
        put?: never;
        /** Create a payment service of the authenticated person */
        post: operations["createPaymentService"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/services/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read one payment service of the authenticated person */
        get: operations["getPaymentService"];
        /** Replace the fields of one payment service of the authenticated person */
        put: operations["updatePaymentService"];
        post?: never;
        /** Delete one payment service of the authenticated person with its occurrences */
        delete: operations["deletePaymentService"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/services/{id}/attachments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the documents of a payment service */
        get: operations["listPaymentServiceAttachments"];
        put?: never;
        /** Attach a document to a payment service */
        post: operations["uploadPaymentServiceAttachment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/services/{id}/attachments/{fileId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Detach a document from a payment service */
        delete: operations["deletePaymentServiceAttachment"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/services/{id}/occurrences": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the history of one payment service after generating the periods that have come */
        get: operations["getPaymentServiceOccurrences"];
        put?: never;
        /** Add a payment to a service of the authenticated person outside its rhythm */
        post: operations["createPaymentServiceOccurrence"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/services/{id}/renewal": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Renew a payment service of the authenticated person with a new, linked service */
        post: operations["renewPaymentService"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/services/{id}/schedule-change": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Start a new rhythm of a payment service at its first period that is not generated yet */
        post: operations["changePaymentServiceSchedule"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/settings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return the payment reminder settings of the authenticated person */
        get: operations["getPaymentSettings"];
        /** Save the payment reminder settings of the authenticated person */
        put: operations["updatePaymentSettings"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/payments/statistics": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the settled amounts of six consecutive months */
        get: operations["getPaymentStatistics"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/profile/language": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return the language of the authenticated person */
        get: operations["getLanguage"];
        /** Set the language of the authenticated person */
        put: operations["setLanguage"];
        post?: never;
        /** Remove the language of the authenticated person */
        delete: operations["resetLanguage"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/profile/timezone": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return the time zone of the authenticated person */
        get: operations["getTimeZone"];
        /** Set the time zone of the authenticated person */
        put: operations["setTimeZone"];
        post?: never;
        /** Remove the time zone of the authenticated person */
        delete: operations["resetTimeZone"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Search notes, tags, tasks and task lists of the authenticated person */
        get: operations["searchAll"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tags": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the tags of the authenticated person */
        get: operations["getTags"];
        put?: never;
        /** Create a tag of the authenticated person */
        post: operations["createTag"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tags/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return one tag of the authenticated person */
        get: operations["getTag"];
        /** Rename and recolor one tag of the authenticated person */
        put: operations["updateTag"];
        post?: never;
        /** Delete one tag of the authenticated person */
        delete: operations["deleteTag"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/task-lists": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the task lists of the authenticated person */
        get: operations["getTaskLists"];
        put?: never;
        /** Create a task list of the authenticated person */
        post: operations["createTaskList"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/task-lists/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return one task list of the authenticated person */
        get: operations["getTaskList"];
        /** Rename one task list of the authenticated person */
        put: operations["updateTaskList"];
        post?: never;
        /** Delete one task list of the authenticated person */
        delete: operations["deleteTaskList"];
        options?: never;
        head?: never;
        /** Archive or restore one task list of the authenticated person */
        patch: operations["archiveTaskList"];
        trace?: never;
    };
    "/api/v1/task-lists/{id}/position": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Move one task list of the authenticated person */
        put: operations["moveTaskList"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/task-lists/{listId}/kanban-columns": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the kanban columns of one task list */
        get: operations["getKanbanColumns"];
        put?: never;
        /** Create a kanban column of one task list */
        post: operations["createKanbanColumn"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/task-lists/{listId}/kanban-columns/{columnId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Rename one kanban column of a task list */
        put: operations["updateKanbanColumn"];
        post?: never;
        /** Delete one kanban column of a task list */
        delete: operations["deleteKanbanColumn"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/task-lists/{listId}/kanban-columns/{columnId}/position": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Move one kanban column of a task list */
        put: operations["moveKanbanColumn"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the tasks of the authenticated person */
        get: operations["getTasks"];
        put?: never;
        /** Create a task of the authenticated person */
        post: operations["createTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/day-order": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Order the tasks shown for one day */
        put: operations["orderTaskDay"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/occurrences": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the occurrences of the authenticated person's repeating tasks */
        get: operations["listTaskOccurrences"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Return one task of the authenticated person */
        get: operations["getTask"];
        /** Replace one task of the authenticated person */
        put: operations["updateTask"];
        post?: never;
        /** Delete one task of the authenticated person */
        delete: operations["deleteTask"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/archive": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Archive one task of the authenticated person */
        post: operations["archiveTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/attachments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** List the attachments of a task */
        get: operations["listTaskAttachments"];
        put?: never;
        /** Attach a file to a task of the authenticated person */
        post: operations["uploadTaskAttachment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/attachments/{fileId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Detach a file from a task */
        delete: operations["deleteTaskAttachment"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Complete one task of the authenticated person */
        post: operations["completeTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/kanban-card": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Move one task card of the authenticated person */
        put: operations["moveKanbanCard"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/occurrences/{date}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Settle one occurrence of a repeating task */
        put: operations["setTaskOccurrenceStatus"];
        post?: never;
        /** Return one occurrence to the open state */
        delete: operations["clearTaskOccurrenceStatus"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/position": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Move one open task of the authenticated person */
        put: operations["moveTaskPosition"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/reopen": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reopen one completed task of the authenticated person */
        post: operations["reopenTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/tasks/{id}/restore": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Restore one archived task of the authenticated person */
        post: operations["restoreTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/vault": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read the wrapped private session key */
        get: operations["getVault"];
        /** Change the private session password */
        put: operations["replaceVault"];
        /** Set the private session password */
        post: operations["createVault"];
        /** Delete the encrypted data and the private session password */
        delete: operations["deleteVault"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/vault/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Record an unlock or a lock of the private session */
        post: operations["recordVaultEvent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        ApiException: {
            /** @enum {string} */
            code: "file_too_large" | "file_type_not_allowed" | "file_name_invalid" | "note_not_found" | "note_archived" | "note_content_invalid" | "note_title_invalid" | "note_tags_invalid" | "note_flags_invalid" | "note_list_not_found" | "note_list_name_invalid" | "note_list_position_invalid" | "note_list_not_empty" | "invalid_note_filter" | "append_request_conflict" | "note_encryption_mismatch" | "note_has_attachments" | "note_cipher_invalid" | "private_session_required" | "notification_encryption_unavailable" | "pushover_not_configured" | "pushover_test_failed" | "payment_method_not_found" | "payment_method_name_invalid" | "payment_method_field_not_allowed" | "payment_method_expiry_incomplete" | "payment_reminder_override_invalid" | "payment_method_in_use" | "payment_method_retired" | "payment_method_single_use_spent" | "payment_method_single_use_default" | "payment_service_not_found" | "payment_service_title_invalid" | "payment_service_currency_required" | "payment_provider_url_invalid" | "payment_service_end_date_required" | "payment_service_end_before_start" | "payment_service_method_retired" | "payment_service_method_single_use" | "payment_date_out_of_range" | "payment_schedule_too_long" | "schedule_change_not_allowed" | "payment_service_already_renewed" | "payment_service_has_renewal" | "payment_service_end_locked" | "payment_renewal_anchor_invalid" | "payment_renewal_conflicts_with_history" | "occurrence_not_found" | "occurrence_already_settled" | "occurrence_changed" | "occurrence_not_settled" | "occurrence_not_one_off" | "occurrence_title_invalid" | "occurrence_target_not_allowed" | "occurrence_amount_required" | "occurrence_amount_invalid" | "occurrence_currency_required" | "reminder_date_in_past" | "occurrence_moment_out_of_range" | "search_query_invalid" | "invalid_credentials" | "local_username_taken" | "credential_conflict" | "password_change_required" | "invalid_password" | "password_mismatch" | "tag_not_found" | "tag_name_taken" | "tag_name_invalid" | "task_list_not_found" | "task_list_name_invalid" | "task_list_position_invalid" | "kanban_column_not_found" | "kanban_column_name_invalid" | "kanban_column_position_invalid" | "kanban_column_not_in_list" | "task_list_not_empty" | "task_not_found" | "task_archived" | "task_not_active" | "task_not_reorderable" | "task_position_invalid" | "task_title_invalid" | "task_description_invalid" | "task_zone_invalid" | "task_tags_too_many" | "invalid_task_filter" | "invalid_schedule" | "invalid_schedule_range" | "recurrence_requires_schedule" | "recurrence_not_allowed_for_multi_day_range" | "recurrence_weekdays_anchor_invalid" | "invalid_occurrence_window" | "occurrence_not_in_series" | "task_not_recurring" | "occurrence_status_invalid" | "invalid_reminder" | "reminder_requires_schedule" | "reminder_not_allowed_for_range" | "token_not_found" | "token_name_invalid" | "token_expiry_invalid" | "vault_not_set" | "vault_already_set" | "bad_request" | "validation_failed" | "invalid_body" | "unknown_field" | "invalid_sort" | "valid_time_zone" | "unauthenticated" | "forbidden" | "not_found" | "method_not_allowed" | "not_acceptable" | "unsupported_media_type" | "payload_too_large" | "too_many_requests" | "internal_error";
            detail: string;
            errors: {
                code: string;
                params: {
                    [key: string]: unknown;
                };
                pointer: string;
            }[];
            /** Format: uri */
            instance?: string;
            params?: {
                [key: string]: unknown;
            };
            /** Format: int32 */
            status: number;
            title: string;
            /** Format: uri */
            type: string;
        };
        ApiFieldError: {
            code: string;
            params: {
                [key: string]: unknown;
            };
            pointer: string;
        };
        ApiTokenRequest: {
            /**
             * Format: date-time
             * @description The optional future expiry moment; null means it never expires
             */
            expiresAt?: string | null;
            /** @description The token name shown on the list */
            name: string;
            /** @description The operation scope; READ allows reads, WRITE allows reads and approved writes */
            scope: components["schemas"]["TokenScope"];
        };
        ApiTokenResponse: {
            /**
             * Format: date-time
             * @description When the token was created
             */
            createdAt: string;
            /**
             * Format: date-time
             * @description When the token expires; null means never
             */
            expiresAt?: string | null;
            /**
             * Format: uuid
             * @description The API token id
             */
            id: string;
            /**
             * Format: date-time
             * @description When the token was last used; null before the first use
             */
            lastUsedAt?: string | null;
            /** @description The token name */
            name: string;
            /** @description The short display prefix of the token value */
            prefix: string;
            /**
             * Format: date-time
             * @description When the token was revoked; null means active
             */
            revokedAt?: string | null;
            /** @description The operation scope */
            scope: components["schemas"]["TokenScope"];
        };
        ChangePasswordRequest: {
            currentPassword: string;
            newPassword: string;
        };
        CorrectPaymentRequest: {
            /**
             * @description The amount, at least 0 with two decimals; empty means unknown, never zero; a paid payment keeps an amount
             * @example 89
             */
            amount?: number | null;
            /**
             * @description The currency, three capital letters (ISO 4217); the current currency when omitted
             * @example PLN
             */
            currency?: string | null;
            /**
             * Format: date
             * @description The due date; setting it moves AWAITING_INVOICE to EXPECTED, removing it of an open payment the other way; a paid or skipped payment keeps its state
             */
            dueDate?: string | null;
            /** @description A plain-text note, up to 1000 characters; empty clears it */
            note?: string | null;
        };
        CreatedApiTokenResponse: {
            /**
             * Format: date-time
             * @description When the token was created
             */
            createdAt: string;
            /**
             * Format: date-time
             * @description When the token expires; null means never
             */
            expiresAt?: string | null;
            /**
             * Format: uuid
             * @description The API token id
             */
            id: string;
            /**
             * Format: date-time
             * @description When the token was last used; null before the first use
             */
            lastUsedAt?: string | null;
            /** @description The token name */
            name: string;
            /** @description The short display prefix of the token value */
            prefix: string;
            /**
             * Format: date-time
             * @description When the token was revoked; null means active
             */
            revokedAt?: string | null;
            /** @description The operation scope */
            scope: components["schemas"]["TokenScope"];
            /** @description The full token value, returned only once at creation */
            token: string;
        };
        KanbanCardRequest: {
            /**
             * Format: uuid
             * @description The target kanban column of the task list; null means no column
             */
            kanbanColumnId?: string | null;
            /**
             * Format: int32
             * @description The 1-based target position in the column; a value above the column size is clamped to the end
             * @example 3
             */
            targetPosition: number;
        };
        KanbanColumnPositionRequest: {
            /**
             * Format: int32
             * @description The 1-based target position; a value above the list size is clamped to the last position
             * @example 3
             */
            targetPosition: number;
        };
        KanbanColumnRequest: {
            /**
             * @description The kanban column name; edges are trimmed
             * @example Do zrobienia
             */
            name: string;
        };
        KanbanColumnResponse: {
            /**
             * Format: uuid
             * @description The kanban column id
             */
            id: string;
            /**
             * @description The stored kanban column name
             * @example Do zrobienia
             */
            name: string;
            /**
             * Format: int32
             * @description The dense 1-based position in the list
             * @example 1
             */
            position: number;
        };
        /** @enum {string} */
        Language: "PL" | "EN";
        LanguageRequest: {
            /**
             * @description The language of the person
             * @example PL
             * @enum {string}
             */
            language: "PL" | "EN";
        };
        LanguageResponse: {
            /**
             * @description The language that notifications and messages use
             * @enum {string}
             */
            effectiveLanguage: "PL" | "EN";
            /** @description The language stored for the person; null means not chosen yet */
            language?: components["schemas"]["Language"] | null;
        };
        LocalUserResponse: {
            /** Format: uuid */
            id: string;
            mustChangePassword: boolean;
            username: string;
        };
        LoginOptionsResponse: {
            /** @description Whether at least one local account exists */
            local: boolean;
            /** @description Whether an OIDC provider is configured */
            oidc: boolean;
        };
        LoginRequest: {
            password: string;
            username: string;
        };
        MeResponse: {
            /** @description The display name stored at the first login */
            displayName: string;
            /**
             * Format: uuid
             * @description The person identifier
             */
            id: string;
            /**
             * @description The effective language of the person
             * @enum {string}
             */
            language: "PL" | "EN";
            /**
             * @description How the person signed in
             * @enum {string}
             */
            loginMethod: "OIDC" | "LOCAL";
            /** @description Whether this local session requires a password change */
            mustChangePassword: boolean;
            /** @description The effective time zone of the person */
            timeZone: string;
        };
        NewLocalAccountRequest: {
            temporaryPassword: string;
            username: string;
        };
        NewNoteListRequest: {
            /** @description Whether the notes of the list are encrypted; absent means no */
            encrypted?: boolean | null;
            /**
             * @description The note list name; edges are trimmed
             * @example Praca
             */
            name: string;
        };
        NewOneOffPaymentRequest: {
            /**
             * @description The amount, at least 0 with two decimals; empty means unknown, never zero
             * @example 180
             */
            amount?: number | null;
            /**
             * @description The currency, three capital letters (ISO 4217); required with an amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * Format: date
             * @description The due date; without it the payment waits for an invoice
             */
            dueDate?: string | null;
            /**
             * Format: uuid
             * @description The method chosen now and suggested again at the settlement; not retired
             */
            methodId?: string | null;
            /** @description A plain-text note, up to 1000 characters */
            note?: string | null;
            /** @description The ids of the person's tags; none when omitted */
            tagIds?: string[] | null;
            /**
             * @description The title; edges are trimmed
             * @example Bicycle insurance
             */
            title: string;
        };
        NewPaymentServiceRequest: {
            /** @description Information only: the provider renews the service by itself. True when omitted; false needs an end date */
            autoRenew?: boolean | null;
            /**
             * @description The currency, three capital letters (ISO 4217); required with an amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * @description The amount of one period, at least 0 with two decimals; empty means unknown, never zero
             * @example 186.4
             */
            defaultAmount?: number | null;
            /**
             * Format: uuid
             * @description The default payment method; it must be the person's, not retired and not a single-use card
             */
            defaultMethodId?: string | null;
            /** @description A plain-text description */
            description?: string | null;
            /**
             * Format: date
             * @description The last day periods are generated for; the service stays active through it
             */
            endDate?: string | null;
            /** @description The provider and transfer data */
            provider?: components["schemas"]["ProviderBody"] | null;
            /** @description The reminder overrides of the service */
            reminders?: components["schemas"]["ServiceRemindersBody"] | null;
            /** @description The rhythm of the service */
            schedule: components["schemas"]["ScheduleBody"];
            /** @description MANUAL: the person marks payments; AUTO: velma marks them on the due date. MANUAL when omitted */
            settleMode?: components["schemas"]["SettleMode"] | null;
            /** @description The ids of the person's tags; none when omitted */
            tagIds?: string[] | null;
            /**
             * @description The title; edges are trimmed
             * @example Electricity
             */
            title: string;
            /** @description SUBSCRIPTION or BILL */
            type: components["schemas"]["ServiceType"];
        };
        NewServicePaymentRequest: {
            /**
             * @description The amount, at least 0 with two decimals; empty means unknown, never zero
             * @example 45
             */
            amount?: number | null;
            /**
             * @description The currency, three capital letters (ISO 4217); the currency of the service when omitted
             * @example PLN
             */
            currency?: string | null;
            /**
             * Format: date
             * @description The due date; without it the payment waits for an invoice
             */
            dueDate?: string | null;
            /**
             * Format: uuid
             * @description The method chosen now and suggested again at the settlement; not retired
             */
            methodId?: string | null;
            /** @description A plain-text note, up to 1000 characters */
            note?: string | null;
            /**
             * @description The title; edges are trimmed
             * @example Extra settlement
             */
            title: string;
        };
        NoteAppendRequest: {
            /** @description The plain-text fragment to append, stored exactly as sent */
            content: string | null;
            /**
             * Format: uuid
             * @description The client-generated idempotency key, reused only for a retry of the same text
             */
            requestId: string;
        };
        NoteAppendResponse: {
            /**
             * Format: int32
             * @description The zero-based index of the appended fragment, counted in Unicode code points
             */
            appendedContentStart: number;
            /** @description The full note after the append */
            note: components["schemas"]["NoteResponse"];
        };
        NoteArchivedFlagsRequest: {
            /** @description true archives the note */
            archived: boolean;
        };
        NoteAttachmentResponse: {
            /** @description The detected content type */
            contentType: string;
            /**
             * Format: date-time
             * @description The moment the file was stored
             */
            createdAt: string;
            /**
             * Format: uuid
             * @description The id of the stored file
             */
            fileId: string;
            /** @description The original file name */
            name: string;
            /**
             * Format: int64
             * @description The file size in bytes
             */
            sizeBytes: number;
        };
        NoteListAssignmentRequest: {
            /** @description The encrypted text, only when the note enters an encrypted list */
            cipherText?: string | null;
            /** @description The readable content, only when the note leaves an encrypted list */
            content?: string | null;
            /**
             * Format: uuid
             * @description The target note list; null means the Inbox
             */
            listId: string | null;
            /** @description The readable title, only when the note leaves an encrypted list */
            title?: string | null;
        };
        NoteListPositionRequest: {
            /**
             * Format: int32
             * @description The 1-based target position; a value above the catalog size is clamped to the last position
             * @example 3
             */
            targetPosition: number;
        };
        NoteListRequest: {
            /**
             * @description The note list name; edges are trimmed
             * @example Praca
             */
            name: string;
        };
        NoteListResponse: {
            /** @description Whether the notes of the list are encrypted */
            encrypted: boolean;
            /**
             * Format: uuid
             * @description The note list id
             */
            id: string;
            /**
             * @description The stored note list name
             * @example Praca
             */
            name: string;
            /**
             * Format: int32
             * @description The dense 1-based position in the person's catalog
             * @example 1
             */
            position: number;
        };
        NotePinnedFlagsRequest: {
            /** @description true pins the note */
            pinned: boolean;
        };
        NoteRequest: {
            /** @description The encrypted title and content of a note of an encrypted list */
            cipherText?: string | null;
            /** @description The plain-text content, stored exactly as sent including whitespace; absent for a note of an encrypted list */
            content?: string | null;
            /**
             * Format: uuid
             * @description The note list on creation; a missing value means the Inbox
             */
            listId?: string | null;
            tagIds?: string[] | null;
            /** @description The optional title; blank means none */
            title?: string | null;
        };
        NoteResponse: {
            /** @description Whether the note is archived */
            archived: boolean;
            /** @description The encrypted title and content; null for a readable note */
            cipherText?: string | null;
            /** @description The stored plain-text content; empty for an encrypted note */
            content: string;
            /**
             * Format: date-time
             * @description The moment the note was created
             */
            createdAt: string;
            /**
             * Format: uuid
             * @description The note id
             */
            id: string;
            /**
             * Format: uuid
             * @description The note list; null means the Inbox
             */
            listId?: string | null;
            /** @description Whether the note is pinned */
            pinned: boolean;
            /** @description The ids of the attached tags */
            tagIds: string[];
            /** @description The stored note title; null means no title */
            title?: string | null;
            /**
             * Format: date-time
             * @description The moment the note was last changed
             */
            updatedAt: string;
        };
        /** @enum {string} */
        OccurrenceBucket: "SETTLED" | "SKIPPED" | "AWAITING_INVOICE" | "OVERDUE" | "DUE";
        /** @enum {string} */
        OccurrenceOrigin: "SCHEDULE" | "ADDITIONAL" | "ONE_OFF";
        /** @enum {string} */
        OccurrenceStatus: "OPEN" | "COMPLETED" | "SKIPPED";
        PageResponseKanbanColumnResponse: {
            items: components["schemas"]["KanbanColumnResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PageResponseNoteListResponse: {
            items: components["schemas"]["NoteListResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PageResponseNoteResponse: {
            items: components["schemas"]["NoteResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PageResponsePaymentMethodResponse: {
            items: components["schemas"]["PaymentMethodResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PageResponsePaymentServiceItemResponse: {
            items: components["schemas"]["PaymentServiceItemResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PageResponsePaymentServiceOccurrenceResponse: {
            items: components["schemas"]["PaymentServiceOccurrenceResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PageResponseTagResponse: {
            items: components["schemas"]["TagResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PageResponseTaskListResponse: {
            items: components["schemas"]["TaskListResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PageResponseTaskResponse: {
            items: components["schemas"]["TaskResponse"][];
            /** Format: int32 */
            page: number;
            /** Format: int32 */
            size: number;
            /** Format: int64 */
            totalElements: number;
            /** Format: int32 */
            totalPages: number;
        };
        PaymentAmountTotalBody: {
            /** @description Whether anything, known or unknown, was counted */
            hasData: boolean;
            /** @description Whether the sum misses unknown amounts */
            incomplete: boolean;
            /** @description The sum of the known amounts */
            known: number;
            /**
             * Format: int32
             * @description How many known amounts the sum holds; 0 together with unknownCount 0 means no data
             */
            knownCount: number;
            /**
             * Format: int32
             * @description How many amounts were unknown
             */
            unknownCount: number;
        };
        PaymentAttachmentResponse: {
            /** @description The detected content type */
            contentType: string;
            /**
             * Format: date-time
             * @description The moment the file was stored
             */
            createdAt: string;
            /**
             * Format: uuid
             * @description The id of the stored file
             */
            fileId: string;
            /** @description The original file name */
            name: string;
            /**
             * Format: int64
             * @description The file size in bytes
             */
            sizeBytes: number;
        };
        PaymentCurrencyAmountBody: {
            /** @description The amount, rounded to two places */
            amount: number;
            /** @description The ISO 4217 code */
            currency: string;
        };
        PaymentMethodRequest: {
            /** @description The bank name; BANK_ACCOUNT only */
            bankName?: string | null;
            /**
             * Format: int32
             * @description The month of the last day a card is valid, 1-12; CARD only; with expiryYear
             */
            expiryMonth?: number | null;
            /**
             * Format: int32
             * @description The days before the expiry for CUSTOM; absent for INHERIT and OFF
             */
            expiryReminderDays?: number | null;
            /** @description How the card expiry reminder behaves; CARD only, not for a single-use card; INHERIT when omitted */
            expiryReminderMode?: components["schemas"]["ReminderMode"] | null;
            /**
             * Format: int32
             * @description The year of the last day a card is valid; CARD only; with expiryMonth
             */
            expiryYear?: number | null;
            /**
             * @description The last four digits of a card; CARD only
             * @example 4242
             */
            lastFour?: string | null;
            /**
             * @description The method name; edges are trimmed
             * @example Main card
             */
            name: string;
            /**
             * Format: email
             * @description The PayPal e-mail address; PAYPAL only
             */
            paypalEmail?: string | null;
            /** @description A card that is spent on its first settlement; CARD only, false when omitted */
            singleUse?: boolean | null;
            /** @description The kind of the method */
            type: components["schemas"]["PaymentMethodType"];
        };
        PaymentMethodResponse: {
            /** @description The bank name of a bank account; null when not set */
            bankName?: string | null;
            /**
             * Format: int32
             * @description In how many services the method is the default
             */
            defaultServiceCount: number;
            /**
             * Format: date
             * @description The last day the card is valid, the end of its expiry month; the client counts the days left from the person's own business date. Null when no expiry is set
             */
            expiresOn?: string | null;
            /**
             * Format: int32
             * @description The month of the last valid day of a card, 1-12; null when not set
             */
            expiryMonth?: number | null;
            /**
             * Format: int32
             * @description The days before the expiry; set only for the CUSTOM mode
             */
            expiryReminderDays?: number | null;
            /** @description The card expiry reminder mode; null for every kind but CARD */
            expiryReminderMode?: components["schemas"]["ReminderMode"] | null;
            /**
             * Format: int32
             * @description The year of the last valid day of a card; null when not set
             */
            expiryYear?: number | null;
            /**
             * Format: uuid
             * @description The method id
             */
            id: string;
            /** @description Whether a settlement used the method, so its type, last four digits, expiry and single-use flag cannot change (409 PAYMENT_METHOD_IN_USE); the name stays editable */
            identityLocked: boolean;
            /**
             * @description The last four digits of a card; null when not set
             * @example 4242
             */
            lastFour?: string | null;
            /**
             * @description The stored method name
             * @example Main card
             */
            name: string;
            /** @description The PayPal e-mail address; null when not set */
            paypalEmail?: string | null;
            /** @description Whether the method is out of every choice while its history stays */
            retired: boolean;
            /** @description Whether the card is spent on its first settlement */
            singleUse: boolean;
            /** @description The kind of the method */
            type: components["schemas"]["PaymentMethodType"];
            /**
             * Format: date-time
             * @description When a retired single-use card was used: the moment of its settlement; null otherwise
             */
            usedAt?: string | null;
        };
        /** @enum {string} */
        PaymentMethodType: "CARD" | "BANK_ACCOUNT" | "PAYPAL" | "CASH" | "OTHER";
        PaymentMonthCurrencyBody: {
            /** @description Waiting for an invoice in the month */
            awaitingInvoice: components["schemas"]["PaymentAmountTotalBody"];
            /** @description Waiting for an invoice since an earlier month, outside the month sums */
            carriedAwaitingInvoice: components["schemas"]["PaymentAmountTotalBody"];
            /** @description Overdue from earlier months, outside the month sums */
            carriedOverdue: components["schemas"]["PaymentAmountTotalBody"];
            /** @description The ISO 4217 code; null collects payments without a currency */
            currency?: string | null;
            /** @description Overdue in the month */
            overdue: components["schemas"]["PaymentAmountTotalBody"];
            /** @description Due today or later in the month */
            remaining: components["schemas"]["PaymentAmountTotalBody"];
            /** @description Paid in the month */
            settled: components["schemas"]["PaymentAmountTotalBody"];
        };
        PaymentMonthHistoryBody: {
            /** @description One entry per currency seen in the three months; a total without data means no data, a known zero is a real zero */
            currencies: components["schemas"]["PaymentMonthHistoryCurrencyBody"][];
            /** @description The month, yyyy-MM */
            month: string;
        };
        PaymentMonthHistoryCurrencyBody: {
            /** @description The ISO 4217 code; null collects payments without a currency */
            currency?: string | null;
            /** @description The settled sum */
            settled: components["schemas"]["PaymentAmountTotalBody"];
        };
        PaymentMonthOwedBody: {
            /**
             * Format: int32
             * @description The payments waiting for an invoice
             */
            awaitingCount: number;
            /** @description One entry per currency */
            currencies: components["schemas"]["PaymentMonthOwedCurrencyBody"][];
            /**
             * Format: int32
             * @description The overdue payments
             */
            overdueCount: number;
            /**
             * Format: int32
             * @description The due and overdue payments: the size of the settle session queue
             */
            queueCount: number;
        };
        PaymentMonthOwedCurrencyBody: {
            /** @description Waiting for an invoice, shown apart */
            awaitingInvoice: components["schemas"]["PaymentAmountTotalBody"];
            /** @description The ISO 4217 code; null collects payments without a currency */
            currency?: string | null;
            /** @description Due and overdue, including the overdue of earlier months */
            toPay: components["schemas"]["PaymentAmountTotalBody"];
        };
        PaymentMonthProgressBody: {
            /**
             * Format: int32
             * @description Paid manually or automatically
             */
            settled: number;
            /**
             * Format: int32
             * @description All stored occurrences of the month, skipped ones included
             */
            total: number;
        };
        PaymentMonthProjectionBody: {
            /** @description The default amount; null when unknown */
            amount?: number | null;
            /**
             * @description The currency of the amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * Format: date
             * @description The due date; null for a service that waits for an invoice
             */
            dueDate?: string | null;
            /**
             * Format: int32
             * @description Days from today to the due date; null without a due date
             */
            dueInDays?: number | null;
            /** @description The default method of the service */
            method?: components["schemas"]["ServiceMethodBody"] | null;
            /**
             * Format: date
             * @description The schedule period
             */
            period: string;
            /** @description The provider and transfer data of the service */
            provider: components["schemas"]["ProviderBody"];
            /** @description The service */
            service: components["schemas"]["ServiceLinkBody"];
            /** @description How the service settles */
            serviceSettleMode: components["schemas"]["SettleMode"];
            /** @description The tags of the service */
            tags: components["schemas"]["ServiceTagBody"][];
        };
        PaymentMonthResponse: {
            /** @description The average monthly cost of the active services per currency */
            averageMonthlyCost: components["schemas"]["PaymentCurrencyAmountBody"][];
            /** @description The sums of the selected month per currency */
            currencies: components["schemas"]["PaymentMonthCurrencyBody"][];
            /** @description The settled sums of the three months before the selected one, newest first */
            history: components["schemas"]["PaymentMonthHistoryBody"][];
            /**
             * @description The selected month, yyyy-MM
             * @example 2027-01
             */
            month: string;
            /** @description What is owed today, independent of the selected month */
            owed: components["schemas"]["PaymentMonthOwedBody"];
            /** @description The progress of the selected month */
            progress: components["schemas"]["PaymentMonthProgressBody"];
            /** @description The virtual periods of the month that are not generated yet */
            projections: components["schemas"]["PaymentMonthProjectionBody"][];
            /** @description The payments of the month and the carried overdue and waiting ones, by due date */
            rows: components["schemas"]["PaymentMonthRowBody"][];
            /**
             * Format: date
             * @description Today in the zone of the person
             */
            today: string;
        };
        PaymentMonthRowBody: {
            /** @description The amount; null when unknown, never zero for unknown */
            amount?: number | null;
            /** @description The dashboard group */
            bucket: components["schemas"]["OccurrenceBucket"];
            /** @description Whether the payment belongs to an earlier month and is shown because it is still overdue or waiting for an invoice; it is outside the sums of the month */
            carried: boolean;
            /**
             * @description The currency of the amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * Format: date
             * @description The due date; null for a payment that waits for an invoice
             */
            dueDate?: string | null;
            /**
             * Format: int32
             * @description Days from today to the due date, negative after it; null without a due date
             */
            dueInDays?: number | null;
            /**
             * Format: uuid
             * @description The occurrence id
             */
            id: string;
            /** @description The method the payment was settled with when paid, otherwise the chosen one, otherwise the default of the service */
            method?: components["schemas"]["ServiceMethodBody"] | null;
            /**
             * @description The dashboard month, yyyy-MM: the month of the due date, otherwise of the period; null for an undated payment
             * @example 2027-01
             */
            month?: string | null;
            /** @description The note */
            note?: string | null;
            /** @description Where the payment comes from */
            origin: components["schemas"]["OccurrenceOrigin"];
            /** @description Whether the payment is EXPECTED with a due date before today */
            overdue: boolean;
            /**
             * Format: date-time
             * @description The moment of payment of a paid payment
             */
            paidAt?: string | null;
            /** @description Whether the payment is due or overdue and belongs to the month of today or earlier: it is in the settle session queue */
            payNow: boolean;
            /**
             * Format: date
             * @description The schedule period; it never moves with the due date
             */
            period?: string | null;
            /** @description The provider and transfer data of the service; null for a one-off payment */
            provider?: components["schemas"]["ProviderBody"] | null;
            /**
             * Format: date
             * @description The day of "remind me later" of an open payment; null without one
             */
            reminderDate?: string | null;
            /** @description The service; null for a one-off payment */
            service?: components["schemas"]["ServiceLinkBody"] | null;
            /** @description How the service settles; null for a one-off payment */
            serviceSettleMode?: components["schemas"]["SettleMode"] | null;
            /** @description The stored state */
            status: components["schemas"]["PaymentStatus"];
            /** @description The own tags of a one-off payment, otherwise the tags of its service */
            tags: components["schemas"]["ServiceTagBody"][];
            /** @description The title of the payment; the title of its service for a scheduled one */
            title: string;
            /** @description Whether the payment is open and has neither a due date nor a period, so it belongs to no month: it is listed only in the view of today's month, after the dated rows, and counted as waiting for an invoice, but never in a month sum or the progress */
            undated: boolean;
        };
        PaymentOccurrenceResponse: {
            /** @description The amount; null when unknown, never zero for unknown */
            amount?: number | null;
            /** @description The dashboard group */
            bucket: components["schemas"]["OccurrenceBucket"];
            /** @description The method chosen while adding the payment */
            chosenMethod?: components["schemas"]["ServiceMethodBody"] | null;
            /**
             * @description The currency of the amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * @description The dashboard month, yyyy-MM: the month of the due date, otherwise of the period; null for a one-off payment without a date
             * @example 2027-01
             */
            dashboardMonth?: string | null;
            /**
             * Format: date
             * @description The due date; null for a payment that waits for an invoice
             */
            dueDate?: string | null;
            /**
             * Format: date
             * @description The schedule period; it never moves with the due date
             */
            expectedDate?: string | null;
            /**
             * Format: uuid
             * @description The occurrence id
             */
            id: string;
            /** @description The note */
            note?: string | null;
            /** @description Where the payment comes from */
            origin: components["schemas"]["OccurrenceOrigin"];
            /** @description Whether the payment is EXPECTED with a due date before today in the zone of the person; computed, never stored */
            overdue: boolean;
            /**
             * Format: date-time
             * @description The moment of payment of a paid payment
             */
            paidAt?: string | null;
            /** @description The provider and transfer data of the service; null for a one-off payment */
            provider?: components["schemas"]["ProviderBody"] | null;
            /**
             * Format: date
             * @description The day of "remind me later"; null when none is set
             */
            reminderDate?: string | null;
            /** @description The service; null for a one-off payment */
            service?: components["schemas"]["ServiceLinkBody"] | null;
            /** @description How the service settles; null for a one-off payment */
            serviceSettleMode?: components["schemas"]["SettleMode"] | null;
            /** @description The method the payment was settled with */
            settledMethod?: components["schemas"]["ServiceMethodBody"] | null;
            /** @description The stored state */
            status: components["schemas"]["PaymentStatus"];
            /** @description The method to suggest at the settlement: the chosen one, else the default of the service */
            suggestedMethod?: components["schemas"]["ServiceMethodBody"] | null;
            /** @description The own tags of a one-off payment, otherwise the tags of its service */
            tags: components["schemas"]["ServiceTagBody"][];
            /** @description The title of the payment; the title of its service for a scheduled one */
            title: string;
        };
        PaymentScheduleChangeRequest: {
            /**
             * Format: int32
             * @description The number of units between two periods
             */
            interval: number;
            /**
             * Format: date
             * @description The date the new rhythm starts, also its anchor; it must be the first period that is not generated yet, otherwise the answer is 409 with that date in the params
             */
            startsOn: string;
            /** @description The unit of the interval */
            unit: components["schemas"]["ScheduleUnit"];
            /** @description The variant of the new rhythm */
            variant: components["schemas"]["ScheduleVariant"];
        };
        PaymentServiceItemResponse: {
            /**
             * @description The currency of the default amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * @description The default amount of one period; null when unknown
             * @example 186.4
             */
            defaultAmount?: number | null;
            /**
             * Format: date
             * @description The last day periods are generated for
             */
            endDate?: string | null;
            /**
             * Format: uuid
             * @description The service id
             */
            id: string;
            /** @description The default payment method; null when there is none */
            method?: components["schemas"]["ServiceMethodBody"] | null;
            /**
             * Format: date
             * @description The first period date from today on, computed from the rhythm without writing; null for a rhythm without due dates and once the end is passed
             */
            nextDueDate?: string | null;
            /** @description The current rhythm */
            schedule: components["schemas"]["ServiceScheduleBody"];
            /** @description MANUAL or AUTO */
            settleMode: components["schemas"]["SettleMode"];
            /** @description ACTIVE through the end date, ENDED after it; computed on the day of the request */
            state: components["schemas"]["ServiceState"];
            /** @description The tags of the service */
            tags: components["schemas"]["ServiceTagBody"][];
            /** @description The title */
            title: string;
            /** @description SUBSCRIPTION or BILL */
            type: components["schemas"]["ServiceType"];
        };
        PaymentServiceOccurrenceResponse: {
            /** @description The amount; null when unknown, never zero for unknown */
            amount?: number | null;
            /**
             * @description The currency of the amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * Format: date
             * @description The due date; null for an occurrence that waits for an invoice
             */
            dueDate?: string | null;
            /**
             * Format: date
             * @description The schedule period; it never moves with the due date
             */
            expectedDate?: string | null;
            /**
             * Format: uuid
             * @description The occurrence id
             */
            id: string;
            /** @description The note */
            note?: string | null;
            /** @description Where the occurrence comes from */
            origin: components["schemas"]["OccurrenceOrigin"];
            /** @description Whether the occurrence is EXPECTED with a due date before today; computed, never stored */
            overdue: boolean;
            /**
             * Format: date-time
             * @description The moment of payment of a paid occurrence
             */
            paidAt?: string | null;
            /** @description The stored state */
            status: components["schemas"]["PaymentStatus"];
            /** @description The title of an additional payment; a scheduled one has none */
            title?: string | null;
        };
        PaymentServiceReplaceRequest: {
            /** @description Information only: the provider renews the service by itself. True when omitted; false needs an end date */
            autoRenew?: boolean | null;
            /**
             * @description The currency, three capital letters (ISO 4217); required with an amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * @description The amount of one period, at least 0 with two decimals; empty means unknown, never zero
             * @example 186.4
             */
            defaultAmount?: number | null;
            /**
             * Format: uuid
             * @description The default payment method; it must be the person's, not retired and not a single-use card
             */
            defaultMethodId?: string | null;
            /** @description A plain-text description */
            description?: string | null;
            /**
             * Format: date
             * @description The last day periods are generated for; the service stays active through it
             */
            endDate?: string | null;
            /** @description The provider and transfer data */
            provider?: components["schemas"]["ProviderBody"] | null;
            /** @description The reminder overrides of the service */
            reminders?: components["schemas"]["ServiceRemindersBody"] | null;
            /** @description MANUAL: the person marks payments; AUTO: velma marks them on the due date. MANUAL when omitted */
            settleMode?: components["schemas"]["SettleMode"] | null;
            /** @description The ids of the person's tags; none when omitted */
            tagIds?: string[] | null;
            /**
             * @description The title; edges are trimmed
             * @example Electricity
             */
            title: string;
            /** @description SUBSCRIPTION or BILL */
            type: components["schemas"]["ServiceType"];
        };
        PaymentServiceResponse: {
            /** @description Information only: the provider renews the service by itself */
            autoRenew: boolean;
            /**
             * @description The currency of the default amount
             * @example PLN
             */
            currency?: string | null;
            /**
             * @description The default amount of one period; null when unknown
             * @example 186.4
             */
            defaultAmount?: number | null;
            /** @description The plain-text description */
            description?: string | null;
            /**
             * Format: date
             * @description The last day periods are generated for
             */
            endDate?: string | null;
            /**
             * Format: uuid
             * @description The service id
             */
            id: string;
            /** @description The default payment method; null when there is none */
            method?: components["schemas"]["ServiceMethodBody"] | null;
            /** @description The service that renews this one; null when it was not renewed */
            next?: components["schemas"]["ServiceLinkBody"] | null;
            /**
             * Format: date
             * @description The first period date from today on, computed from the rhythm without writing; null for a rhythm without due dates and once the end is passed
             */
            nextDueDate?: string | null;
            /** @description The service this one renews; null when it renews none */
            previous?: components["schemas"]["ServiceLinkBody"] | null;
            /** @description The provider and transfer data */
            provider: components["schemas"]["ProviderBody"];
            /** @description The reminder overrides */
            reminders: components["schemas"]["ServiceRemindersBody"];
            /** @description The current rhythm */
            schedule: components["schemas"]["ServiceScheduleBody"];
            /** @description MANUAL or AUTO */
            settleMode: components["schemas"]["SettleMode"];
            /** @description ACTIVE through the end date, ENDED after it; computed on the day of the request */
            state: components["schemas"]["ServiceState"];
            /** @description The tags of the service */
            tags: components["schemas"]["ServiceTagBody"][];
            /** @description The title */
            title: string;
            /** @description SUBSCRIPTION or BILL */
            type: components["schemas"]["ServiceType"];
        };
        PaymentSettingsRequest: {
            /** @description Reminder before a card expires */
            cardExpiry: components["schemas"]["ReminderRuleBody"];
            /** @description Reminder before the due date */
            dueSoon: components["schemas"]["ReminderRuleBody"];
            /** @description Reminder for a period that still has no invoice */
            missingInvoice: components["schemas"]["ReminderRuleBody"];
            /** @description Reminder before the end of a service */
            serviceEnd: components["schemas"]["ReminderRuleBody"];
        };
        PaymentSettingsResponse: {
            /** @description Reminder before a card expires */
            cardExpiry: components["schemas"]["ReminderRuleBody"];
            /** @description Reminder before the due date */
            dueSoon: components["schemas"]["ReminderRuleBody"];
            /** @description Reminder for a period that still has no invoice */
            missingInvoice: components["schemas"]["ReminderRuleBody"];
            /** @description Reminder before the end of a service */
            serviceEnd: components["schemas"]["ReminderRuleBody"];
        };
        PaymentStatisticsResponse: {
            /**
             * @description The first month of the window, yyyy-MM
             * @example 2026-07
             */
            from: string;
            /** @description The six months of the window, yyyy-MM */
            months: string[];
            /** @description Skipped payments per service and month, only for services that skipped any */
            skipped: components["schemas"]["PaymentStatisticsSkippedBody"][];
            /** @description One table per currency that has a settled payment in the window */
            tables: components["schemas"]["PaymentStatisticsTableBody"][];
        };
        PaymentStatisticsRowBody: {
            /** @description Whether the service has ended */
            ended: boolean;
            /** @description One total per month of the window */
            months: components["schemas"]["PaymentAmountTotalBody"][];
            /** @description The service; null for the row of one-off payments */
            service?: components["schemas"]["ServiceLinkBody"] | null;
            /** @description The sum over the window */
            total: components["schemas"]["PaymentAmountTotalBody"];
        };
        PaymentStatisticsSkippedBody: {
            /** @description One count per month of the window */
            counts: number[];
            /**
             * Format: uuid
             * @description The service; null for one-off payments
             */
            serviceId?: string | null;
        };
        PaymentStatisticsTableBody: {
            /** @description The known sum divided by the months of the window */
            averagePerMonth: number;
            /** @description The ISO 4217 code; null collects payments without a currency */
            currency?: string | null;
            /** @description The sum of the window */
            grandTotal: components["schemas"]["PaymentAmountTotalBody"];
            /** @description The sum of every month */
            monthTotals: components["schemas"]["PaymentAmountTotalBody"][];
            /** @description One row per service, the one-off payments last */
            rows: components["schemas"]["PaymentStatisticsRowBody"][];
        };
        /** @enum {string} */
        PaymentStatus: "EXPECTED" | "AWAITING_INVOICE" | "PAID_MANUAL" | "AUTO_SETTLED" | "SKIPPED";
        ProviderBody: {
            /** @description The account number (IBAN) */
            accountNumber?: string | null;
            /** @description The customer number */
            customerNumber?: string | null;
            /** @description The login at the provider */
            login?: string | null;
            /** @description The provider phone */
            phone?: string | null;
            /** @description The recipient of the transfer */
            recipient?: string | null;
            /** @description The title of the transfer */
            transferTitle?: string | null;
            /**
             * @description The provider site; only an absolute http or https address with a host is accepted
             * @example https://provider.example.com
             */
            url?: string | null;
        };
        PushoverSettingsRequest: {
            /** @description The Pushover application token */
            applicationToken: string;
            /** @description The Pushover user key */
            userKey: string;
        };
        PushoverSettingsResponse: {
            /** @description Whether the server has the key encryption configured */
            available: boolean;
            /** @description Whether stored Pushover keys exist for the person */
            configured: boolean;
        };
        /** @enum {string} */
        Recurrence: "DAILY" | "WEEKDAYS" | "WEEKLY" | "MONTHLY" | "YEARLY";
        RemindPaymentRequest: {
            /**
             * Format: date
             * @description The day of the reminder; not before today in the zone of the person
             * @example 2027-01-05
             */
            date: string;
        };
        /** @enum {string} */
        ReminderMode: "INHERIT" | "CUSTOM" | "OFF";
        ReminderOverrideBody: {
            /**
             * Format: int32
             * @description The days for CUSTOM, 0 means the day itself; absent for INHERIT and OFF
             */
            days?: number | null;
            /** @description INHERIT follows the settings of the person, CUSTOM uses the days, OFF never reminds */
            mode: components["schemas"]["ReminderMode"];
        };
        ReminderRuleBody: {
            /**
             * Format: int32
             * @description The number of days, 0 means the day itself
             * @example 3
             */
            days: number;
            /** @description Whether the reminder is on */
            enabled: boolean;
        };
        ResetPasswordRequest: {
            temporaryPassword: string;
        };
        ScheduleBody: {
            /**
             * Format: date
             * @description The date of the first period; every later period is counted from it
             */
            anchor: string;
            /**
             * Format: int32
             * @description The number of units between two periods
             * @example 1
             */
            interval: number;
            /** @description The unit of the interval */
            unit: components["schemas"]["ScheduleUnit"];
            /** @description FIXED_DAY: an occurrence has the period date as its due date and the default amount; UNTIL_INVOICE: it has neither and waits for an invoice */
            variant: components["schemas"]["ScheduleVariant"];
        };
        /** @enum {string} */
        ScheduleUnit: "DAYS" | "WEEKS" | "MONTHS" | "YEARS";
        /** @enum {string} */
        ScheduleVariant: "FIXED_DAY" | "UNTIL_INVOICE";
        SearchNoteResponse: {
            /** @description Whether the note is archived */
            archived: boolean;
            /** @description The stored plain-text content */
            content: string;
            /**
             * Format: date-time
             * @description The moment the note was created
             */
            createdAt: string;
            /**
             * Format: uuid
             * @description The note id
             */
            id: string;
            /**
             * Format: uuid
             * @description The note list; null means the Inbox
             */
            listId?: string | null;
            /** @description Whether the note is pinned */
            pinned: boolean;
            /** @description The ids of the attached tags */
            tagIds: string[];
            /** @description The stored note title; null means no title */
            title?: string | null;
            /**
             * Format: date-time
             * @description The moment the note was last changed
             */
            updatedAt: string;
        };
        SearchResponse: {
            /** @description The matching notes of the person */
            notes: components["schemas"]["SearchNoteResponse"][];
            /** @description The matching tags of the person */
            tags: components["schemas"]["SearchTagResponse"][];
            /** @description The matching task lists of the person */
            taskLists: components["schemas"]["SearchTaskListResponse"][];
            /** @description The matching tasks of the person */
            tasks: components["schemas"]["SearchTaskResponse"][];
        };
        SearchTagResponse: {
            /** @description The palette token of the tag; null means no color */
            color?: components["schemas"]["TagColor"] | null;
            /**
             * Format: uuid
             * @description The tag id
             */
            id: string;
            /**
             * @description The stored tag name
             * @example Praca
             */
            name: string;
            /**
             * Format: int64
             * @description The number of notes, tasks and payments using the tag
             * @example 4
             */
            usageCount: number;
        };
        SearchTaskListResponse: {
            /** @description Whether the list is archived */
            archived: boolean;
            /**
             * Format: uuid
             * @description The task list id
             */
            id: string;
            /**
             * @description The stored task list name
             * @example Praca
             */
            name: string;
            /**
             * Format: int32
             * @description The dense 1-based position in the person's catalog
             * @example 1
             */
            position: number;
        };
        SearchTaskResponse: {
            /** @description Whether the task is archived */
            archived: boolean;
            /**
             * Format: date-time
             * @description The moment the task was archived; null means not archived
             */
            archivedAt?: string | null;
            /**
             * Format: date-time
             * @description The moment the task was created
             */
            createdAt: string;
            /** @description The stored plain-text description */
            description?: string | null;
            /**
             * Format: date
             * @description The day the deadline falls on; null when the task has no deadline
             */
            dueDay?: string | null;
            /**
             * Format: uuid
             * @description The task id
             */
            id: string;
            /**
             * Format: uuid
             * @description The owning task list; null means the Inbox
             */
            listId?: string | null;
            /** @description Whether the deadline has passed, computed on every read */
            overdue: boolean;
            /** @description The ids of the attached tags */
            tagIds: string[];
            /** @description The stored task title */
            title: string;
        };
        ServiceLinkBody: {
            /**
             * Format: uuid
             * @description The service id
             */
            id: string;
            /** @description The service title */
            title: string;
        };
        ServiceMethodBody: {
            /**
             * Format: uuid
             * @description The method id
             */
            id: string;
            /** @description The last four digits of a card; null otherwise */
            lastFour?: string | null;
            /** @description The method name */
            name: string;
            /** @description Whether the method left every choice */
            retired: boolean;
            /** @description The kind of the method */
            type: components["schemas"]["PaymentMethodType"];
        };
        ServiceRemindersBody: {
            /** @description The reminder before the due date; INHERIT when omitted */
            dueSoon?: components["schemas"]["ReminderOverrideBody"] | null;
            /** @description The reminder for a period without an invoice; INHERIT when omitted */
            missingInvoice?: components["schemas"]["ReminderOverrideBody"] | null;
            /** @description The reminder before the end of the service; INHERIT when omitted */
            serviceEnd?: components["schemas"]["ReminderOverrideBody"] | null;
        };
        ServiceScheduleBody: {
            /**
             * Format: date
             * @description The date of the first period of the current rhythm
             */
            anchor: string;
            /**
             * Format: date
             * @description The first date the current rhythm applies to; equal to the anchor
             */
            effectiveFrom: string;
            /**
             * Format: int32
             * @description The number of units between two periods
             */
            interval: number;
            /** @description The unit of the interval */
            unit: components["schemas"]["ScheduleUnit"];
            /** @description What an occurrence carries */
            variant: components["schemas"]["ScheduleVariant"];
        };
        /** @enum {string} */
        ServiceState: "ACTIVE" | "ENDED";
        ServiceTagBody: {
            /** @description The palette token of the color; null for no color */
            color?: components["schemas"]["TagColor"] | null;
            /**
             * Format: uuid
             * @description The tag id
             */
            id: string;
            /** @description The tag name */
            name: string;
        };
        /** @enum {string} */
        ServiceType: "SUBSCRIPTION" | "BILL";
        SessionResponse: {
            /** Format: date-time */
            createdAt: string;
            current: boolean;
            id: string;
            ipAddress?: string | null;
            /** Format: date-time */
            lastUsedAt: string;
            userAgent?: string | null;
        };
        /** @enum {string} */
        SettleMode: "MANUAL" | "AUTO";
        SettlePaymentRequest: {
            /**
             * @description The paid amount of PAID_MANUAL, at least 0; zero is valid; ignored for SKIPPED
             * @example 2450
             */
            amount?: number | null;
            /**
             * @description The currency, three capital letters (ISO 4217); the currency of the payment and then of its service when omitted; 400 when none is known
             * @example PLN
             */
            currency?: string | null;
            /**
             * Format: uuid
             * @description The method paid with, not retired; the method chosen on the payment and then the default of its service when omitted. A single-use card is retired by this settlement
             */
            methodId?: string | null;
            /** @description A plain-text note, up to 1000 characters; replaces the note when given */
            note?: string | null;
            /**
             * Format: date-time
             * @description The moment of payment; now when omitted
             */
            paidAt?: string | null;
            /** @description PAID_MANUAL or SKIPPED; AUTO_SETTLED is never accepted (400) */
            status: components["schemas"]["PaymentStatus"];
        };
        /** @enum {string} */
        TagColor: "INDIGO" | "BLUE" | "GREEN" | "ORANGE" | "RED" | "TEAL" | "VIOLET" | "PINK";
        TagRequest: {
            /** @description The palette token of the tag; null means no color */
            color?: components["schemas"]["TagColor"] | null;
            /**
             * @description The tag name; edges are trimmed and one leading # is removed
             * @example Praca
             */
            name: string;
        };
        TagResponse: {
            /** @description The palette token of the tag; null means no color */
            color?: components["schemas"]["TagColor"] | null;
            /**
             * Format: uuid
             * @description The tag id
             */
            id: string;
            /**
             * @description The stored tag name
             * @example Praca
             */
            name: string;
            /**
             * Format: int64
             * @description The number of notes, tasks and payments using the tag
             * @example 4
             */
            usageCount: number;
        };
        TaskAttachmentResponse: {
            /** @description The detected content type */
            contentType: string;
            /**
             * Format: date-time
             * @description The moment the file was stored
             */
            createdAt: string;
            /**
             * Format: uuid
             * @description The id of the stored file
             */
            fileId: string;
            /** @description The original file name */
            name: string;
            /**
             * Format: int64
             * @description The file size in bytes
             */
            sizeBytes: number;
        };
        TaskCreateRequest: {
            /** @description The plain-text description; edges are trimmed */
            description?: string | null;
            /**
             * Format: date-time
             * @description The local end of a timed range
             */
            endAt?: string | null;
            /**
             * Format: date
             * @description The exclusive end date of a whole-day range
             */
            endDateExclusive?: string | null;
            /**
             * Format: uuid
             * @description The kanban column of the list; a missing value means no column
             */
            kanbanColumnId?: string | null;
            /**
             * Format: uuid
             * @description The owning task list; a missing value means the Inbox
             */
            listId?: string | null;
            /** @description The task priority; a missing value means NONE */
            priority?: components["schemas"]["TaskPriority"] | null;
            /** @description The recurrence rule; requires a schedule */
            recurrence?: components["schemas"]["Recurrence"] | null;
            /** @description The unique reminder minutes before the reference moment; sorted ascending */
            reminders?: number[] | null;
            /**
             * Format: date-time
             * @description The local start of a timed schedule
             */
            startAt?: string | null;
            /**
             * Format: date
             * @description The first day of a whole-day schedule
             */
            startDate?: string | null;
            /** @description The ids of the person's tags */
            tagIds?: string[] | null;
            /**
             * @description The task title; edges are trimmed
             * @example Kupić mleko
             */
            title: string;
        };
        TaskDayOrderRequest: {
            /** @description The task ids in their new order */
            taskIds: string[] | null;
        };
        TaskListArchiveRequest: {
            /** @description true archives the list, false restores it */
            archived: boolean;
        };
        TaskListPositionRequest: {
            /**
             * Format: int32
             * @description The 1-based target position; a value above the catalog size is clamped to the last position
             * @example 3
             */
            targetPosition: number;
        };
        TaskListRequest: {
            /**
             * @description The task list name; edges are trimmed
             * @example Praca
             */
            name: string;
        };
        TaskListResponse: {
            /** @description Whether the list is archived */
            archived: boolean;
            /**
             * Format: uuid
             * @description The task list id
             */
            id: string;
            /**
             * @description The stored task list name
             * @example Praca
             */
            name: string;
            /**
             * Format: int32
             * @description The dense 1-based position in the person's catalog
             * @example 1
             */
            position: number;
        };
        TaskOccurrenceResponse: {
            /**
             * Format: date
             * @description The date of the occurrence
             */
            date: string;
            /**
             * Format: date-time
             * @description The end of a timed range occurrence, resolved in the task zone
             */
            end?: string | null;
            /** @description Whether an open occurrence is at or after its deadline */
            overdue: boolean;
            /**
             * Format: date-time
             * @description The start of a timed occurrence, resolved in the task zone
             */
            start?: string | null;
            /** @description The state of the occurrence */
            status: components["schemas"]["OccurrenceStatus"];
            /**
             * Format: uuid
             * @description The id of the repeating task
             */
            taskId: string;
        };
        TaskOccurrenceStatusRequest: {
            /**
             * @description The settled status of the occurrence
             * @enum {string}
             */
            status: "COMPLETED" | "SKIPPED";
        };
        TaskPositionRequest: {
            /**
             * Format: int32
             * @description The 1-based target position among the open tasks; a value above the range is clamped to the end
             * @example 3
             */
            targetPosition: number;
        };
        TaskPositionResponse: {
            /**
             * Format: uuid
             * @description The task id
             */
            id: string;
            /**
             * Format: int32
             * @description The 1-based position among the open tasks of the list
             */
            position: number;
        };
        /** @enum {string} */
        TaskPriority: "NONE" | "LOW" | "MEDIUM" | "HIGH";
        TaskResponse: {
            /**
             * Format: date-time
             * @description The moment the task was archived; null means not archived
             */
            archivedAt?: string | null;
            /**
             * Format: date-time
             * @description The moment the task was completed; null means still open
             */
            completedAt?: string | null;
            /**
             * Format: date-time
             * @description The moment the task was created
             */
            createdAt: string;
            /**
             * Format: int32
             * @description The manual place in the Today and Upcoming views; null until ordered
             */
            dayPosition?: number | null;
            /** @description The stored plain-text description */
            description?: string | null;
            /**
             * Format: date
             * @description The day the deadline falls on; null when the task has no deadline
             */
            dueDay?: string | null;
            /**
             * Format: date-time
             * @description The local end of a timed range
             */
            endAt?: string | null;
            /**
             * Format: date
             * @description The exclusive end date of a whole-day range
             */
            endDateExclusive?: string | null;
            /**
             * Format: uuid
             * @description The task id
             */
            id: string;
            /**
             * Format: uuid
             * @description The kanban column of the task; null means no column
             */
            kanbanColumnId?: string | null;
            /**
             * Format: int32
             * @description The 1-based position in the column; null outside an active card
             */
            kanbanPosition?: number | null;
            /**
             * Format: uuid
             * @description The owning task list; null means the Inbox
             */
            listId?: string | null;
            /** @description Whether the deadline has passed, computed on every read */
            overdue: boolean;
            /** @description The task priority */
            priority: components["schemas"]["TaskPriority"];
            /** @description The recurrence rule; null means the task does not repeat */
            recurrence?: components["schemas"]["Recurrence"] | null;
            /** @description The reminder minutes before the reference moment, sorted ascending */
            reminders: number[];
            /**
             * Format: date-time
             * @description The local start of a timed schedule
             */
            startAt?: string | null;
            /**
             * Format: date
             * @description The first day of a whole-day schedule
             */
            startDate?: string | null;
            /** @description The ids of the attached tags */
            tagIds: string[];
            /** @description The stored task title */
            title: string;
            /** @description The IANA zone of the schedule; null means no schedule */
            zone?: string | null;
        };
        TaskUpdateRequest: {
            /** @description The plain-text description; edges are trimmed */
            description?: string | null;
            /**
             * Format: date-time
             * @description The local end of a timed range
             */
            endAt?: string | null;
            /**
             * Format: date
             * @description The exclusive end date of a whole-day range
             */
            endDateExclusive?: string | null;
            /**
             * Format: uuid
             * @description The kanban column of the list; a missing value means no column
             */
            kanbanColumnId?: string | null;
            /**
             * Format: uuid
             * @description The owning task list; a missing value means the Inbox
             */
            listId?: string | null;
            /** @description The task priority; a missing value means NONE */
            priority?: components["schemas"]["TaskPriority"] | null;
            /** @description The recurrence rule; requires a schedule */
            recurrence?: components["schemas"]["Recurrence"] | null;
            /** @description The unique reminder minutes before the reference moment; sorted ascending */
            reminders?: number[] | null;
            /**
             * Format: date-time
             * @description The local start of a timed schedule
             */
            startAt?: string | null;
            /**
             * Format: date
             * @description The first day of a whole-day schedule
             */
            startDate?: string | null;
            /** @description The ids of the person's tags */
            tagIds?: string[] | null;
            /**
             * @description The task title; edges are trimmed
             * @example Kupić mleko
             */
            title: string;
            /** @description The IANA zone of the schedule; a missing value keeps the stored zone */
            zone?: string | null;
        };
        TimeZoneRequest: {
            /**
             * @description The IANA time zone name
             * @example Europe/Warsaw
             */
            zone: string;
        };
        TimeZoneResponse: {
            /** @description The zone that the person's dates and times use */
            effectiveZone: string;
            /** @description Whether the zone is the person's own or the instance default */
            source: components["schemas"]["TimeZoneSource"];
            /** @description The zone stored for the person; null means the instance default */
            zone?: string | null;
        };
        /** @enum {string} */
        TimeZoneSource: "PERSON" | "DEFAULT";
        /** @enum {string} */
        TokenScope: "READ" | "WRITE";
        VaultEventRequest: {
            /**
             * @description What happened
             * @enum {string}
             */
            event: "UNLOCKED" | "LOCKED_BY_USER" | "LOCKED_BY_TIMEOUT";
        };
        VaultKeyRequest: {
            /**
             * Format: int32
             * @description The PBKDF2 iteration count
             */
            iterations: number;
            /** @description The base64 salt of the password key */
            salt: string;
            /** @description The versioned wrapped data key */
            wrappedKey: string;
        };
        VaultKeyResponse: {
            /**
             * Format: int32
             * @description The PBKDF2 iteration count
             */
            iterations: number;
            /** @description The base64 salt of the password key */
            salt: string;
            /** @description The versioned wrapped data key */
            wrappedKey: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    listLocalUsers: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The local accounts. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LocalUserResponse"][];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Administrator role required. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createLocalUser: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewLocalAccountRequest"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LocalUserResponse"];
                };
            };
            /** @description Invalid username or temporary password. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Username taken. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    resetLocalPassword: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ResetPasswordRequest"];
            };
        };
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Invalid temporary password. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Unknown local account. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The password changed concurrently. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    logInLocally: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginRequest"];
            };
        };
        responses: {
            /** @description The local account was signed in. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description The username or password is invalid. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description There are no local accounts. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getLoginOptions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LoginOptionsResponse"];
                };
            };
        };
    };
    downloadFile: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                fileId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The stored file. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/octet-stream": string;
                    "application/pdf": string;
                    "image/jpeg": string;
                    "image/png": string;
                    "image/webp": string;
                    "text/plain": string;
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The file was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MeResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    changeMyPassword: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ChangePasswordRequest"];
            };
        };
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description The current or new password is invalid for this session. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    listMySessions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SessionResponse"][];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    revokeMyOtherSessions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Every other session was ended. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    revokeMySession: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The session was ended. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The session was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    listApiTokens: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The person's API tokens, newest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiTokenResponse"][];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createApiToken: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ApiTokenRequest"];
            };
        };
        responses: {
            /** @description The created token with its full value. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CreatedApiTokenResponse"];
                };
            };
            /** @description The token name, scope or expiry is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    revokeApiToken: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The token was revoked. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The API token was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getNoteLists: {
        parameters: {
            query?: {
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of the person's note lists. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponseNoteListResponse"];
                };
            };
            /** @description The paging or sort parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createNoteList: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewNoteListRequest"];
            };
        };
        responses: {
            /** @description The created note list. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteListResponse"];
                };
            };
            /** @description The note list name is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description An encrypted list needs an unlocked private session. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getNoteList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The note list. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteListResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updateNoteList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoteListRequest"];
            };
        };
        responses: {
            /** @description The renamed note list. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteListResponse"];
                };
            };
            /** @description The note list name is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteNoteList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The note list was removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note list still contains notes. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    moveNoteList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoteListPositionRequest"];
            };
        };
        responses: {
            /** @description The whole ordered note-list catalog after the move. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteListResponse"][];
                };
            };
            /** @description The target position is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    listNotes: {
        parameters: {
            query?: {
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
                /** @description true lists archived notes; a missing value means false */
                archived?: boolean | null;
                /** @description true lists pinned notes, false unpinned ones; missing means both */
                pinned?: boolean | null;
                /** @description only notes changed after this ISO-8601 instant */
                updatedAfter?: string | null;
                /** @description only notes of this note list; a missing value means all notes */
                listId?: string | null;
                /** @description true lists only notes of the Inbox; cannot be combined with listId */
                inbox?: boolean | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of the person's notes. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponseNoteResponse"];
                };
            };
            /** @description The paging, sort or filter parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createNote: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoteRequest"];
            };
        };
        responses: {
            /** @description The created note. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteResponse"];
                };
            };
            /** @description The title, content or tag count is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description A tag or note list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getNote: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The note. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updateNote: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoteRequest"];
            };
        };
        responses: {
            /** @description The updated note. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteResponse"];
                };
            };
            /** @description The title, content or tag count is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note or a tag was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note is archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteNote: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The note and its tag assignments were deleted. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    patchNoteFlags: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NotePinnedFlagsRequest"] | components["schemas"]["NoteArchivedFlagsRequest"];
            };
        };
        responses: {
            /** @description The note with its new flag. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteResponse"];
                };
            };
            /** @description The body does not set exactly one known flag. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    appendNote: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoteAppendRequest"];
            };
        };
        responses: {
            /** @description The full note and the start of the appended fragment. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteAppendResponse"];
                };
            };
            /** @description The fragment is blank or the result is too long. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note is archived or the request key was reused. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    listNoteAttachments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The attachment metadata of the note. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteAttachmentResponse"][];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    uploadNoteAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                };
            };
        };
        responses: {
            /** @description The stored attachment metadata. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteAttachmentResponse"];
                };
            };
            /** @description The file type or file name is not allowed. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note is archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The file is too large. */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteNoteAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                fileId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The attachment was detached. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note or the attachment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    moveNoteToList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NoteListAssignmentRequest"];
            };
        };
        responses: {
            /** @description The note with its new list assignment. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NoteResponse"];
                };
            };
            /** @description The listId field is missing or invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note or the target note list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The note is archived, has attachments, or the text does not match the list. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getNotificationSettings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The Pushover presence and the server encryption state. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PushoverSettingsResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    setPushoverSettings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PushoverSettingsRequest"];
            };
        };
        responses: {
            /** @description The stored Pushover settings. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PushoverSettingsResponse"];
                };
            };
            /** @description A key is empty or too long. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The server has no notification encryption configured. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deletePushoverSettings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The keys are gone, also when they were never set. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    testPushover: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Pushover accepted the test message. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The person has no stored Pushover keys. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Pushover rejected the test message or did not answer. */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The server has no notification encryption configured. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentMethods: {
        parameters: {
            query?: {
                retired?: boolean;
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of active or retired methods. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponsePaymentMethodResponse"];
                };
            };
            /** @description The paging or sort parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createPaymentMethod: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentMethodRequest"];
            };
        };
        responses: {
            /** @description The created method. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentMethodResponse"];
                };
            };
            /** @description A field is invalid or does not belong to the kind. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentMethod: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The method. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentMethodResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updatePaymentMethod: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentMethodRequest"];
            };
        };
        responses: {
            /** @description The updated method. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentMethodResponse"];
                };
            };
            /** @description A field is invalid or does not belong to the kind. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The method is in the settlement history, so its card digits and expiry cannot change. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deletePaymentMethod: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The method was removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentDashboard: {
        parameters: {
            query?: {
                /**
                 * @description The month, yyyy-MM; the month of today when missing
                 * @example 2027-01
                 */
                month?: string | null;
                /** @description Tags a payment must all carry; repeat the parameter */
                tagId?: string[] | null;
                /** @description The method of the payment */
                methodId?: string | null;
                /** @description How the service settles */
                settleMode?: "MANUAL" | "AUTO" | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The month with its sums per currency, progress, what is owed today, the average monthly cost, the three earlier months, the payments and the virtual projections. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentMonthResponse"];
                };
            };
            /** @description A parameter is invalid or the month is outside the supported years. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createPaymentOccurrence: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewOneOffPaymentRequest"];
            };
        };
        responses: {
            /** @description The new one-off payment, with its Location. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentOccurrenceResponse"];
                };
            };
            /** @description A field is invalid, the amount has no currency, or the chosen method is retired. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description A tag or the chosen method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentOccurrence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The payment with its service, transfer data, suggested method, bucket, overdue flag, dashboard month and tags. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentOccurrenceResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    correctPaymentOccurrence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CorrectPaymentRequest"];
            };
        };
        responses: {
            /** @description The corrected payment; the rhythm of its service is untouched. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentOccurrenceResponse"];
                };
            };
            /** @description A field is invalid, a paid payment lost its amount, or the amount has no currency. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deletePaymentOccurrence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The payment was removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Only a one-off payment can be deleted. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    listPaymentOccurrenceAttachments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The attachment metadata, oldest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentAttachmentResponse"][];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    uploadPaymentOccurrenceAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                };
            };
        };
        responses: {
            /** @description The stored attachment metadata. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentAttachmentResponse"];
                };
            };
            /** @description The file is not a PDF, JPEG, PNG or WEBP by content and extension, or its name is invalid (FILE_TYPE_NOT_ALLOWED, FILE_NAME_INVALID). */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The file is too large (FILE_TOO_LARGE). */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deletePaymentOccurrenceAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                fileId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The attachment was detached and its file removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment or the attachment was not found; a file of another parent stays. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    remindPaymentOccurrence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RemindPaymentRequest"];
            };
        };
        responses: {
            /** @description The payment with its reminder date. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentOccurrenceResponse"];
                };
            };
            /** @description The date is missing, outside the supported years or before today (REMINDER_DATE_IN_PAST). */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment is already paid or skipped (OCCURRENCE_ALREADY_SETTLED). */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    cancelPaymentOccurrenceReminder: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The payment without a reminder date. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentOccurrenceResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    reopenPaymentOccurrence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The payment is EXPECTED with a due date or AWAITING_INVOICE without; a known amount stays. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentOccurrenceResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment is neither paid nor skipped. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    settlePaymentOccurrence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SettlePaymentRequest"];
            };
        };
        responses: {
            /** @description The settled payment. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentOccurrenceResponse"];
                };
            };
            /** @description The target is not PAID_MANUAL or SKIPPED, a paid payment has no valid amount or currency, or the method is retired. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment or the method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The payment is already paid or skipped (OCCURRENCE_ALREADY_SETTLED), or the single-use card was already used. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentServices: {
        parameters: {
            query?: {
                state?: "ACTIVE" | "ENDED" | "ALL";
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of services by state, each with its next due date, tags and default method. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponsePaymentServiceItemResponse"];
                };
            };
            /** @description The paging or sort parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createPaymentService: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewPaymentServiceRequest"];
            };
        };
        responses: {
            /** @description The created service. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentServiceResponse"];
                };
            };
            /** @description A field is invalid: the address is not http or https, the amount is negative or has more than two decimals, the schedule holds too many periods, or the default method is retired or a single-use card. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description A tag or the default method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentService: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The service with the links of its renewal chain. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentServiceResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updatePaymentService: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentServiceReplaceRequest"];
            };
        };
        responses: {
            /** @description The updated service; the rhythm is unchanged. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentServiceResponse"];
                };
            };
            /** @description A field is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service, a tag or the default method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The end date of a renewed service cannot change. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deletePaymentService: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The service and its occurrences were removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service has a newer renewal. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    listPaymentServiceAttachments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The attachment metadata, oldest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentAttachmentResponse"][];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    uploadPaymentServiceAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                };
            };
        };
        responses: {
            /** @description The stored attachment metadata. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentAttachmentResponse"];
                };
            };
            /** @description The file is not a PDF, JPEG, PNG or WEBP by content and extension, or its name is invalid (FILE_TYPE_NOT_ALLOWED, FILE_NAME_INVALID). */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The file is too large (FILE_TOO_LARGE). */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deletePaymentServiceAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                fileId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The attachment was detached and its file removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service or the attachment was not found; a file of another parent stays. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentServiceOccurrences: {
        parameters: {
            query?: {
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of occurrences, newest first. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponsePaymentServiceOccurrenceResponse"];
                };
            };
            /** @description The paging parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createPaymentServiceOccurrence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewServicePaymentRequest"];
            };
        };
        responses: {
            /** @description The new additional payment, with its Location; it shows the tags of the service. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentOccurrenceResponse"];
                };
            };
            /** @description A field is invalid, the amount has no currency, or the chosen method is retired. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service or the chosen method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    renewPaymentService: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NewPaymentServiceRequest"];
            };
        };
        responses: {
            /** @description The new service; the old one ends on its anchor. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentServiceResponse"];
                };
            };
            /** @description A field is invalid, the renewal does not start after the old service, or the new rhythm holds too many periods. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service, a tag or the default method was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service was already renewed, or it has settled payments on or after the renewal date. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    changePaymentServiceSchedule: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentScheduleChangeRequest"];
            };
        };
        responses: {
            /** @description The service with its new rhythm; the existing occurrences are untouched. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentServiceResponse"];
                };
            };
            /** @description A field is invalid or the new rhythm holds too many periods. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The service was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The start date is not the first period that is not generated yet; the allowed date is in the params of the error. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentSettings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The stored settings, or the defaults with everything off. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentSettingsResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updatePaymentSettings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PaymentSettingsRequest"];
            };
        };
        responses: {
            /** @description The stored settings. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentSettingsResponse"];
                };
            };
            /** @description A rule is missing or its days are outside 0-365. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getPaymentStatistics: {
        parameters: {
            query?: {
                /**
                 * @description The first of six months, yyyy-MM; by default the window ends with the month of today
                 * @example 2026-07
                 */
                from?: string | null;
                /** @description Tags a payment must all carry; repeat the parameter */
                tagId?: string[] | null;
                /** @description The method of the payment */
                methodId?: string | null;
                /** @description How the service settles */
                settleMode?: "MANUAL" | "AUTO" | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One table per currency with a row per service, the one-off row and the totals. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentStatisticsResponse"];
                };
            };
            /** @description A parameter is invalid or the month is outside the supported years. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getLanguage: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanguageResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    setLanguage: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LanguageRequest"];
            };
        };
        responses: {
            /** @description The stored and effective language. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LanguageResponse"];
                };
            };
            /** @description The language is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    resetLanguage: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getTimeZone: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OK */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimeZoneResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    setTimeZone: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TimeZoneRequest"];
            };
        };
        responses: {
            /** @description The stored and effective time zone. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimeZoneResponse"];
                };
            };
            /** @description The time zone is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    resetTimeZone: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description No Content */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    searchAll: {
        parameters: {
            query?: {
                q?: string | null;
                noteListId?: string | null;
                noteInbox?: boolean | null;
                taskListId?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The matching notes, tags, tasks and task lists of the person. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SearchResponse"];
                };
            };
            /** @description The search query or note filter is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getTags: {
        parameters: {
            query?: {
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of the person's tags. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponseTagResponse"];
                };
            };
            /** @description The paging or sort parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createTag: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TagRequest"];
            };
        };
        responses: {
            /** @description The created tag. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TagResponse"];
                };
            };
            /** @description The name or color is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description A tag with this name already exists. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getTag: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The tag with its usage count. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TagResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The tag was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updateTag: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TagRequest"];
            };
        };
        responses: {
            /** @description The updated tag. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TagResponse"];
                };
            };
            /** @description The name or color is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The tag was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description A tag with this name already exists. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteTag: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The tag was removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The tag was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getTaskLists: {
        parameters: {
            query?: {
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
                /**
                 * @description Return the archived lists instead of the active ones
                 * @example false
                 */
                archived?: boolean | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of the person's active or archived task lists. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponseTaskListResponse"];
                };
            };
            /** @description The paging or sort parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createTaskList: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskListRequest"];
            };
        };
        responses: {
            /** @description The created task list. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskListResponse"];
                };
            };
            /** @description The task list name is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getTaskList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The task list. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskListResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updateTaskList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskListRequest"];
            };
        };
        responses: {
            /** @description The renamed task list. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskListResponse"];
                };
            };
            /** @description The task list name is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteTaskList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The task list was removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list still contains tasks. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    archiveTaskList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskListArchiveRequest"];
            };
        };
        responses: {
            /** @description The task list with its new archived flag. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskListResponse"];
                };
            };
            /** @description The archived flag is missing. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    moveTaskList: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskListPositionRequest"];
            };
        };
        responses: {
            /** @description The whole ordered task-list catalog after the move. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskListResponse"][];
                };
            };
            /** @description The target position is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getKanbanColumns: {
        parameters: {
            query?: {
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
            };
            header?: never;
            path: {
                listId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of the list's kanban columns. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponseKanbanColumnResponse"];
                };
            };
            /** @description The paging or sort parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createKanbanColumn: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                listId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["KanbanColumnRequest"];
            };
        };
        responses: {
            /** @description The created kanban column. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KanbanColumnResponse"];
                };
            };
            /** @description The kanban column name is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updateKanbanColumn: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                listId: string;
                columnId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["KanbanColumnRequest"];
            };
        };
        responses: {
            /** @description The renamed kanban column. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KanbanColumnResponse"];
                };
            };
            /** @description The kanban column name is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The kanban column or its task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteKanbanColumn: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                listId: string;
                columnId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The kanban column was removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The kanban column or its task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    moveKanbanColumn: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                listId: string;
                columnId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["KanbanColumnPositionRequest"];
            };
        };
        responses: {
            /** @description The whole ordered list of columns after the move. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KanbanColumnResponse"][];
                };
            };
            /** @description The target position is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The kanban column or its task list was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getTasks: {
        parameters: {
            query?: {
                /**
                 * @description The zero-based page number
                 * @example 0
                 */
                page?: number;
                /**
                 * @description The page size, between 1 and 100
                 * @example 50
                 */
                size?: number;
                /**
                 * @description The sort key: field,asc or field,desc
                 * @example name,asc
                 */
                sort?: string;
                listId?: string | null;
                inbox?: boolean | null;
                /** @description The task state; a missing value means OPEN */
                state?: "OPEN" | "COMPLETED" | "ARCHIVED" | "ALL" | null;
                dueFrom?: string | null;
                dueTo?: string | null;
                overdue?: boolean | null;
                tagId?: string | null;
                completedFrom?: string | null;
                completedTo?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of the person's tasks. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PageResponseTaskResponse"];
                };
            };
            /** @description The filter, paging or sort parameters are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createTask: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskCreateRequest"];
            };
        };
        responses: {
            /** @description The created task. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskResponse"];
                };
            };
            /** @description The task fields or the schedule are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task list or a tag was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    orderTaskDay: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskDayOrderRequest"];
            };
        };
        responses: {
            /** @description The order is stored. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description A task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    listTaskOccurrences: {
        parameters: {
            query: {
                from: string;
                to: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The occurrences inside the window. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskOccurrenceResponse"][];
                };
            };
            /** @description The occurrence window is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The task. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    updateTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskUpdateRequest"];
            };
        };
        responses: {
            /** @description The replaced task. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskResponse"];
                };
            };
            /** @description The task fields, the zone or the schedule are invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task, the task list or a tag was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The task was removed. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    archiveTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The task with its archive timestamp, or the unchanged task. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    listTaskAttachments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The attachment metadata of the task. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskAttachmentResponse"][];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    uploadTaskAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                };
            };
        };
        responses: {
            /** @description The stored attachment metadata. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskAttachmentResponse"];
                };
            };
            /** @description The file type or file name is not allowed. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task is archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The file is too large. */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteTaskAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                fileId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The attachment was detached. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task or the attachment was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    completeTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The task with its completion, or the unchanged task. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskResponse"];
                };
            };
            /** @description The task repeats; only its occurrences can be completed. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task is archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    moveKanbanCard: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["KanbanCardRequest"];
            };
        };
        responses: {
            /** @description The task after the move. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskResponse"];
                };
            };
            /** @description The kanban column is not in the task list. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task is completed or archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    setTaskOccurrenceStatus: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                date: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskOccurrenceStatusRequest"];
            };
        };
        responses: {
            /** @description The occurrence with the stored status. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskOccurrenceResponse"];
                };
            };
            /** @description The status, the task or the date is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task is archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    clearTaskOccurrenceStatus: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                date: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The occurrence has no stored status. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description The task or the date is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task is archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    moveTaskPosition: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TaskPositionRequest"];
            };
        };
        responses: {
            /** @description The whole ordered list of open tasks of the list after the move. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskPositionResponse"][];
                };
            };
            /** @description The target position is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task is completed or archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    reopenTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The task without completion, or the unchanged task. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task is archived. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    restoreTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The task without the archive flag, or the unchanged task. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TaskResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description The task was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    getVault: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description The wrapped key. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VaultKeyResponse"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description No password is set. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    replaceVault: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["VaultKeyRequest"];
            };
        };
        responses: {
            /** @description The key is replaced. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description The key is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description No password is set. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    createVault: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["VaultKeyRequest"];
            };
        };
        responses: {
            /** @description The key is stored. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description The key is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description A password is already set. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    deleteVault: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Everything encrypted is gone. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
    recordVaultEvent: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["VaultEventRequest"];
            };
        };
        responses: {
            /** @description The event is stored. */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description The event is unknown. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Authentication is required. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
            /** @description Access is denied. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/problem+json": components["schemas"]["ApiException"];
                };
            };
        };
    };
}
