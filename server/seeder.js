// Seeds a fresh database with an admin, one property and sample rooms.
//
//   node seeder.js --force       wipe users/properties/rooms and import sample data
//   node seeder.js -d --force    wipe users/properties/rooms
//
// This DELETES data, so it refuses to run without --force. The admin password
// comes from SEED_ADMIN_PASSWORD, or a random one is generated and printed once.

require('dotenv').config({ quiet: true });
const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('./models/User');
const Property = require('./models/Property');
const Room = require('./models/Room');

const args = process.argv.slice(2);
const destroy = args.includes('-d');

if (!args.includes('--force')) {
    console.error('Refusing to run: this deletes all users, properties and rooms.');
    console.error('Re-run with --force if you really mean it (never against the live database).');
    process.exit(1);
}

async function importData() {
    await User.deleteMany();
    await Property.deleteMany();
    await Room.deleteMany();

    const adminPassword = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(12).toString('base64url');
    const admin = await User.create({
        name: 'Admin User',
        email: process.env.SEED_ADMIN_EMAIL || 'thebeyondheaven@gmail.com',
        password: adminPassword,
        role: 'admin'
    });
    console.log(`Admin user created: ${admin.email}`);
    if (!process.env.SEED_ADMIN_PASSWORD) {
        console.log(`Generated admin password (shown once, store it safely): ${adminPassword}`);
    }

    const property = await Property.create({
        name: 'Beyond Heaven Resort',
        description: 'A luxurious escape in Munnar.',
        location: 'Ottamaram, Munnar - Bison Valley Road, Munnar, Kerala 685565',
        amenities: ['WiFi', 'Parking', 'Restaurant'],
        images: ['https://images.unsplash.com/photo-1542314831-068cd1dbfeeb']
    });
    console.log(`Property created: ${property.name}`);

    await Room.insertMany([
        {
            name: 'Valley View Suite',
            type: 'suite',
            price: 5000,
            priceEP: 4000,
            priceMAP: 6000,
            priceExtraBed: 1000,
            maxGuests: 3,
            description: 'Wake up above the clouds with sweeping views of the Munnar hills.',
            propertyId: property._id,
            images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b'],
            features: ['Valley View', 'Private Balcony', 'Room Service']
        },
        {
            name: 'Mist Villa',
            type: 'villa',
            price: 8500,
            priceEP: 7500,
            priceMAP: 9500,
            maxGuests: 2,
            description: 'A secluded villa wrapped in mist and tea gardens.',
            propertyId: property._id,
            images: ['https://images.unsplash.com/photo-1590490360182-c33d57733527'],
            features: ['Jacuzzi', 'Sunset View', 'Fireplace']
        }
    ]);
    console.log('Sample data imported.');
}

async function destroyData() {
    await User.deleteMany();
    await Property.deleteMany();
    await Room.deleteMany();
    console.log('Data destroyed.');
}

mongoose.connect(process.env.MONGO_URI)
    .then(() => (destroy ? destroyData() : importData()))
    .then(() => process.exit(0))
    .catch((err) => {
        console.error(err.message);
        process.exit(1);
    });
