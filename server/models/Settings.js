const mongoose = require('mongoose');

// Site-wide contact details shown in the footer, contact page and structured data.
const SettingsSchema = new mongoose.Schema({
    location: { type: String, maxlength: 300, default: 'Beyond Heaven, Ottamaram, Munnar - Bison Valley Road, Munnar, Kerala 685565' },
    phone1: { type: String, maxlength: 30, default: '+91 9633035175' },
    phone2: { type: String, maxlength: 30, default: '+91 62820 97720' },
    email1: { type: String, maxlength: 254, default: 'thebeyondheaven@gmail.com' },
    email2: { type: String, maxlength: 254, default: '' },
    whatsapp: { type: String, maxlength: 30, default: '+91 99461 82774' },
    instagram: { type: String, maxlength: 300, default: 'https://www.instagram.com/__beyond.heaven__/' },
    facebook: { type: String, maxlength: 300, default: '' },
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Settings', SettingsSchema);
