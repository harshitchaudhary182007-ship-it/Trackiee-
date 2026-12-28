// Runs only on the seller's computer, with their existing Firebase CLI login.
const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const { Client } = require("./node_modules/firebase-tools/lib/apiv2.js");
const auth = require("./node_modules/firebase-tools/lib/auth.js");
const account = auth.getGlobalDefaultAccount();
if (!account) throw Error("Sign in using firebase login first");
auth.setActiveAccount({}, account);
const db = new Client({
  urlPrefix: "https://firestore.googleapis.com",
  apiVersion: "v1",
});
const code = randomBytes(16).toString("hex").toUpperCase();
const project = "trackiee-climb-27";
db.post(
  "projects/" +
    project +
    "/databases/(default)/documents/codes?documentId=" +
    code,
  { fields: { uid: { nullValue: null } } },
)
  .then((r) => {
    if (!r.body.name.endsWith("/codes/" + code))
      throw Error("Check the Firebase console before issuing a code");
    fs.mkdirSync("private", { recursive: true });
    const path = "private/Trackiee-" + code.slice(0, 8) + ".txt";
    fs.writeFileSync(
      path,
      "Trackiee activation code\n" +
        code.match(/.{4}/g).join("-") +
        "\nhttps://" +
        project +
        ".web.app/\n",
      { flag: "wx" },
    );
    console.log("Created one buyer code in " + path);
  })
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
