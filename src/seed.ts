import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./lib/db";
import { Booking, Payment, Review, Turf, User } from "./models";

async function seed() {
  await connectDB();
  await User.syncIndexes();

  const shouldReset = process.argv.includes("--reset");
  if (shouldReset) {
    await Promise.all([
      Review.deleteMany({}),
      Payment.deleteMany({}),
      Booking.deleteMany({}),
      Turf.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log("Cleared existing collections.");
  } else {
    const existing = await User.findOne({ email: "tanvir@turfbook.bd" });
    if (existing) {
      console.log("Database already seeded. Pass --reset to re-seed.");
      await mongoose.disconnect();
      return;
    }
  }

  const passwordHash = await bcrypt.hash("password123", 10);

  const [player1, player2, _blockedPlayer, owner1, owner2, _admin] =
    await User.insertMany([
      {
        name: "Tanvir Ahmed",
        email: "tanvir@turfbook.bd",
        phone: "01711-234567",
        passwordHash,
        role: "PLAYER",
        isBlocked: false,
      },
      {
        name: "Rakib Hasan",
        email: "rakib@turfbook.bd",
        phone: "01812-345678",
        passwordHash,
        role: "PLAYER",
        isBlocked: false,
      },
      {
        name: "Sajid Karim",
        email: "sajid@turfbook.bd",
        phone: "01915-998877",
        passwordHash,
        role: "PLAYER",
        isBlocked: true,
      },
      {
        name: "Farhan Chowdhury",
        email: "owner@turfbook.bd",
        phone: "01713-456789",
        passwordHash,
        role: "OWNER",
        isBlocked: false,
      },
      {
        name: "Mahmudul Islam",
        email: "mahmud@turfbook.bd",
        phone: "01614-567890",
        passwordHash,
        role: "OWNER",
        isBlocked: false,
      },
      {
        name: "Nusrat Jahan",
        email: "admin@turfbook.bd",
        phone: "01700-112233",
        passwordHash,
        role: "ADMIN",
        isBlocked: false,
      },
    ]);

  const [turf1, turf2, turf3, turf4, turf5, turf6] = await Turf.insertMany([
    {
      ownerId: owner1._id,
      name: "KickOff Arena",
      sport: "FOOTBALL_7V7",
      area: "Dhanmondi",
      address: "Satmasjid Rd, Dhanmondi",
      city: "Dhaka",
      pricePerHour: 2800,
      rating: 5,
      reviewCount: 1,
      description:
        "FIFA-grade artificial grass 7v7 pitch with high-mast LED floodlights, netted rooftop enclosure, and clean changing rooms.",
      amenities: ["Floodlights", "Parking", "Changing Room", "Drinking Water"],
      imageUrl:
        "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=1000&q=80",
      openHour: 6,
      closeHour: 23,
      isActive: true,
      isFeatured: true,
    },
    {
      ownerId: owner1._id,
      name: "Gulshan Pitch Club",
      sport: "FUTSAL",
      area: "Gulshan 2",
      address: "Road 71, Gulshan 2",
      city: "Dhaka",
      pricePerHour: 3200,
      rating: 4.5,
      reviewCount: 2,
      description:
        "Premium evening futsal arena in Gulshan 2 with shock-absorbent turf, seating gallery, and dedicated referee service.",
      amenities: ["Floodlights", "Parking", "Washroom", "Cafeteria"],
      imageUrl:
        "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?auto=format&fit=crop&w=1000&q=80",
      openHour: 7,
      closeHour: 24,
      isActive: true,
      isFeatured: true,
    },
    {
      ownerId: owner2._id,
      name: "Banani Box & Turf",
      sport: "BOX_CRICKET",
      area: "Banani",
      address: "Block E, Road 11, Banani",
      city: "Dhaka",
      pricePerHour: 2200,
      rating: 0,
      reviewCount: 0,
      description:
        "Indoor-covered box cricket court built for fast-paced tape-tennis matches rain or shine.",
      amenities: ["Covered Roof", "Floodlights", "Drinking Water", "Scoreboard"],
      imageUrl:
        "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1000&q=80",
      openHour: 8,
      closeHour: 23,
      isActive: true,
      isFeatured: true,
    },
    {
      ownerId: owner2._id,
      name: "North End Turf Uttara",
      sport: "FOOTBALL_7V7",
      area: "Uttara",
      address: "Sector 11, Uttara",
      city: "Dhaka",
      pricePerHour: 2400,
      rating: 0,
      reviewCount: 0,
      description:
        "Spacious outdoor 7v7 pitch in Uttara Sector 11 with bright evening lights and ample parking.",
      amenities: ["Floodlights", "Parking", "First Aid", "Drinking Water"],
      imageUrl:
        "https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=1000&q=80",
      openHour: 6,
      closeHour: 23,
      isActive: true,
      isFeatured: true,
    },
    {
      ownerId: owner1._id,
      name: "Bashundhara Sports Zone",
      sport: "FUTSAL",
      area: "Bashundhara R/A",
      address: "Block D, Bashundhara R/A",
      city: "Dhaka",
      pricePerHour: 3000,
      rating: 0,
      reviewCount: 0,
      description:
        "Modern multi-purpose futsal turf with wide sidelines, locker rooms, and night league setup.",
      amenities: ["Floodlights", "Locker Room", "Parking", "Wi-Fi"],
      imageUrl:
        "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1000&q=80",
      openHour: 6,
      closeHour: 24,
      isActive: true,
      isFeatured: false,
    },
    {
      ownerId: owner2._id,
      name: "Mirpur Smash Court",
      sport: "BADMINTON",
      area: "Mirpur 10",
      address: "Road 4, Mirpur 10",
      city: "Dhaka",
      pricePerHour: 1200,
      rating: 0,
      reviewCount: 0,
      description:
        "BWF-standard cushioned indoor wooden badminton courts with anti-glare overhead lighting.",
      amenities: ["Indoor AC", "Wooden Floor", "Racket Rental", "Parking"],
      imageUrl:
        "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1000&q=80",
      openHour: 7,
      closeHour: 22,
      isActive: true,
      isFeatured: false,
    },
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  const [b1, b2, b3, b4, b5] = await Booking.insertMany([
    {
      turfId: turf1._id,
      playerId: player1._id,
      date: yesterday,
      startHour: 19,
      endHour: 20,
      totalAmount: turf1.pricePerHour,
      status: "COMPLETED",
      paymentStatus: "PAID",
    },
    {
      turfId: turf2._id,
      playerId: player1._id,
      date: yesterday,
      startHour: 20,
      endHour: 21,
      totalAmount: turf2.pricePerHour,
      status: "COMPLETED",
      paymentStatus: "PAID",
    },
    {
      turfId: turf2._id,
      playerId: player2._id,
      date: yesterday,
      startHour: 18,
      endHour: 19,
      totalAmount: turf2.pricePerHour,
      status: "COMPLETED",
      paymentStatus: "PAID",
    },
    {
      turfId: turf1._id,
      playerId: player1._id,
      date: tomorrow,
      startHour: 20,
      endHour: 21,
      totalAmount: turf1.pricePerHour,
      status: "PAID",
      paymentStatus: "PAID",
    },
    {
      turfId: turf3._id,
      playerId: player2._id,
      date: today,
      startHour: 21,
      endHour: 22,
      totalAmount: turf3.pricePerHour,
      status: "CANCELLED",
      paymentStatus: "REFUND_DUE",
    },
  ]);

  await Payment.insertMany([
    {
      bookingId: b1._id,
      userId: player1._id,
      transactionId: "TXN-SEED-1001",
      amount: b1.totalAmount,
      method: "bKash-SSLCommerz",
      status: "PAID",
      valId: "VAL-SEED-1001",
      paidAt: new Date(Date.now() - 2 * 86400000),
    },
    {
      bookingId: b2._id,
      userId: player1._id,
      transactionId: "TXN-SEED-1002",
      amount: b2.totalAmount,
      method: "Nagad-SSLCommerz",
      status: "PAID",
      valId: "VAL-SEED-1002",
      paidAt: new Date(Date.now() - 2 * 86400000),
    },
    {
      bookingId: b3._id,
      userId: player2._id,
      transactionId: "TXN-SEED-1003",
      amount: b3.totalAmount,
      method: "VISA-SSLCommerz",
      status: "PAID",
      valId: "VAL-SEED-1003",
      paidAt: new Date(Date.now() - 2 * 86400000),
    },
    {
      bookingId: b4._id,
      userId: player1._id,
      transactionId: "TXN-SEED-1004",
      amount: b4.totalAmount,
      method: "bKash-SSLCommerz",
      status: "PAID",
      valId: "VAL-SEED-1004",
      paidAt: new Date(),
    },
    {
      bookingId: b5._id,
      userId: player2._id,
      transactionId: "TXN-SEED-1005",
      amount: b5.totalAmount,
      method: "bKash-SSLCommerz",
      status: "REFUND_DUE",
      valId: "VAL-SEED-1005",
      paidAt: new Date(Date.now() - 86400000),
    },
  ]);

  await Review.insertMany([
    {
      turfId: turf1._id,
      userId: player1._id,
      rating: 5,
      comment:
        "Great pitch quality and bright floodlights. Smooth check-in with the owner.",
    },
    {
      turfId: turf2._id,
      userId: player1._id,
      rating: 5,
      comment: "Best futsal turf in Gulshan, clean washrooms and parking.",
    },
    {
      turfId: turf2._id,
      userId: player2._id,
      rating: 4,
      comment: "Good turf surface, slightly busy on weekend evenings.",
    },
  ]);

  console.log("Seeded demo accounts (password: password123):");
  console.log("  Player:  tanvir@turfbook.bd");
  console.log("  Owner:   owner@turfbook.bd");
  console.log("  Admin:   admin@turfbook.bd");
  console.log("  Blocked: sajid@turfbook.bd");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
