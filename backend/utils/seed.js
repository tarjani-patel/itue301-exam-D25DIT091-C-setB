const mongoose = require('mongoose');
const loadEnv = require('../config/env');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');

loadEnv();

const seedDoctors = [
  {
    name: 'Dr. Aarav Sharma',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Mehta',
    specialization: 'Orthopedics',
    consultationFee: 700,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Iyer',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: false,
  },
];

const runSeed = async () => {
  try {
    await connectDB();

    let insertedCount = 0;
    for (const doctorData of seedDoctors) {
      const existing = await Doctor.findOne({
        name: doctorData.name,
        specialization: doctorData.specialization,
      });

      if (!existing) {
        await Doctor.create(doctorData);
        insertedCount += 1;
      }
    }

    console.log(
      `Seed complete. Inserted ${insertedCount} new doctor(s); ${
        seedDoctors.length - insertedCount
      } already existed.`
    );
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Failed to seed doctors:', error.message);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
    process.exit(1);
  }
};

runSeed();
