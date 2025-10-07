import Realm from "realm";

class Note extends Realm.Object {
    static schema = {
        name: "Note",
        primaryKey: "id",
        properties: {
            id: "objectId",
            title: "string",
            content: "string?",
            imageUri: "string?",
            pinned: { type: "bool", default: false },
            reminder: "date?",
            createdAt: "date",
            updatedAt: "date",
            reminderDate: "date?",
        },
    };
}

export default new Realm({
    schema: [Note],
    schemaVersion: 3,
    migration: (oldRealm, newRealm) => {
        if (oldRealm.schemaVersion < 3) {
            const oldObjects = oldRealm.objects("Note");
            const newObjects = newRealm.objects("Note");

            for (let i = 0; i < oldObjects.length; i++) {
                // Ensure backward compatibility: assign default title if missing
                if (!newObjects[i].title || newObjects[i].title.trim() === "") {
                    newObjects[i].title = "Untitled Note";
                }
            }
        }
    },
});
