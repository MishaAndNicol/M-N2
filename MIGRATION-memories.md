# Memories -> Firestore migration

Order matters: rules first, then data, then deploy the cleaned site.
Deploying the cleaned site before the data exists leaves an empty diary.

1. Firebase Console -> Firestore -> Rules: add the block from
   `firestore-memories.rules.txt` to the existing rules, publish.
2. Run the migration script (see header of `scripts/migrate-memories.mjs`)
   with the entries JSON kept outside this repo. Expect 23 documents
   in collection `memories`, each with an `order` field.
3. Deploy this cleaned code. Open Memories signed in, check all
   categories: Us 7, Places 6, Kitchen 5, Games 2, Sweet 3.
4. Only after that, retire the old public repository (its history
   still contains the old site-config and diary text).
