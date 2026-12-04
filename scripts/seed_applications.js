// Script to seed applications for testing pagination
const axios = require('axios');

async function seed() {
  for (let i = 0; i < 60; i++) {
    await axios.post('http://localhost:3000/api/applications', { title: `App ${i}` });
  }
  console.log('Seeded 60 applications.');
}

seed().catch(console.error);