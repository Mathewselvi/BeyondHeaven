// Reset (or create) an admin account from the server's command line.
//
//   node scripts/set-admin-password.js admin@example.com
//
// You are asked for the new password twice. What you type is hidden and is not
// stored in your shell history. Uses MONGO_URI from server/.env.

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
const readline = require('readline');
const { Writable } = require('stream');
const mongoose = require('mongoose');
const User = require('../models/User');

/** One prompt for the whole session; typed characters are not shown. */
function createHiddenPrompt() {
    let muted = false;
    const output = new Writable({
        write(chunk, encoding, callback) {
            if (!muted) process.stdout.write(chunk, encoding);
            callback();
        }
    });
    const rl = readline.createInterface({ input: process.stdin, output, terminal: true });
    rl.on('SIGINT', () => {
        process.stdout.write('\nCancelled.\n');
        process.exit(130);
    });
    const lines = rl[Symbol.asyncIterator](); // buffers lines, so fast input is never lost

    return {
        async ask(question) {
            process.stdout.write(question);
            muted = true;
            const { value } = await lines.next();
            muted = false;
            process.stdout.write('\n');
            return value ?? '';
        },
        close: () => rl.close()
    };
}

async function main() {
    const email = String(process.argv[2] || '').trim().toLowerCase();
    if (!email) {
        console.error('Usage: node scripts/set-admin-password.js <admin-email>');
        process.exit(1);
    }
    if (!process.env.MONGO_URI) {
        console.error('MONGO_URI is not set (see server/.env).');
        process.exit(1);
    }

    const prompt = createHiddenPrompt();
    const password = await prompt.ask('New password (min 8 characters, letters and numbers): ');
    const confirm = await prompt.ask('Repeat new password: ');
    prompt.close();

    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        console.error('Password must be at least 8 characters and contain letters and numbers.');
        process.exit(1);
    }
    if (confirm !== password) {
        console.error('Passwords do not match.');
        process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI);
    const user = await User.findOne({ email }).select('+password');
    if (user) {
        user.password = password;
        user.role = 'admin';
        await user.save();
        console.log(`Password updated for ${email}.`);
        console.log('Logins made with the old password stop working once the updated server code is running.');
    } else {
        await User.create({ name: 'Admin', email, password, role: 'admin' });
        console.log(`No account with that email existed, so a new admin account was created for ${email}.`);
    }
    await mongoose.disconnect();
}

main().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
