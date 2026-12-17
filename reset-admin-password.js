
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const readline = require("readline");

const db = new Database("./database/grand-escape.db");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function resetPassword() {
    const account = db.prepare(
        "SELECT id, full_name, email, role FROM users WHERE id = 1"
    ).get();

    if (!account || account.role !== "admin") {
        console.log("Account ID 1 is not an administrator. No changes made.");
        db.close();
        rl.close();
        return;
    }

    console.log("Administrator:", account.email);

    rl.question("Enter new password (minimum 12 characters): ", password => {
        if (password.length < 12) {
            console.log("Password must contain at least 12 characters.");
            db.close();
            rl.close();
            return;
        }

        rl.question("Confirm new password: ", async confirmation => {
            if (password !== confirmation) {
                console.log("Passwords do not match. No changes made.");
                db.close();
                rl.close();
                return;
            }

            try {
                const hash = await bcrypt.hash(password, 12);

                db.prepare(
                    "UPDATE users SET password_hash = ? WHERE id = ?"
                ).run(hash, 1);

                console.log("Administrator password successfully reset.");
            } catch (error) {
                console.error("Reset failed:", error.message);
            } finally {
                db.close();
                rl.close();
            }
        });
    });
}

resetPassword();
