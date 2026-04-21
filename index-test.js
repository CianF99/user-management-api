/**
 * index-test.js
 * ─────────────────────────────────────────────────────────────────
 * Inserts 60 sample users and runs .explain("executionStats") on
 * queries that exercise every index type defined in the User model.
 *
 * Run with:  node index-test.js
 * ─────────────────────────────────────────────────────────────────
 */

require("dotenv").config();
const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");
const User = require("./models/User");

// ─── SAMPLE DATA (60 users) ──────────────────────────────────────────────────
const hobbiesPool = [
  "reading", "coding", "gaming", "cycling", "painting",
  "cooking", "swimming", "photography", "travelling", "music",
  "dancing", "yoga", "chess", "football", "cricket",
];

const bioTemplates = [
  "Passionate software developer who loves building scalable web applications.",
  "Creative designer with a knack for user experience and interface design.",
  "Data scientist exploring machine learning and artificial intelligence.",
  "Full-stack engineer experienced in Node.js, React and cloud platforms.",
  "DevOps specialist focused on CI/CD pipelines and container orchestration.",
  "Mobile developer crafting beautiful iOS and Android experiences.",
  "Backend engineer who enjoys optimizing database queries and performance.",
  "Frontend developer building responsive and accessible web interfaces.",
  "Security researcher interested in ethical hacking and vulnerability analysis.",
  "Cloud architect designing highly available distributed systems.",
  "Open source contributor and passionate advocate for developer tools.",
  "Machine learning enthusiast working on natural language processing.",
  "Blockchain developer exploring decentralized application architecture.",
  "Game developer creating immersive 2D and 3D gaming experiences.",
  "Technical writer documenting complex systems for developer audiences.",
];

const firstNames = [
  "Alice","Bob","Charlie","Diana","Ethan","Fiona","George","Hannah",
  "Ivan","Julia","Kevin","Laura","Mike","Nina","Oscar","Priya","Quinn",
  "Rachel","Sam","Tina","Uday","Vicky","Walter","Xena","Yash","Zara",
  "Arjun","Bhavna","Chetan","Deepa","Eshaan","Farida","Gaurav","Heena",
  "Ishaan","Jyoti","Karan","Lata","Manish","Neha","Om","Pooja","Ravi",
  "Sneha","Tarun","Uma","Vivek","Wajid","Xiomara","Yasmin","Zaheer",
  "Aditya","Bharat","Chirag","Divya","Esha","Fahad","Girish","Harsh",
];

function generateUsers(count = 60) {
  return Array.from({ length: count }, (_, i) => {
    const name = firstNames[i % firstNames.length];
    const suffix = Math.floor(i / firstNames.length);
    const fullName = suffix === 0 ? name : `${name}${suffix}`;
    const randomHobbies = hobbiesPool
      .sort(() => 0.5 - Math.random())
      .slice(0, Math.floor(Math.random() * 4) + 1);

    // Vary createdAt so TTL tests are meaningful
    const daysAgo = Math.floor(Math.random() * 400);
    const createdAt = new Date(Date.now() - daysAgo * 86400000);

    return {
      name: fullName,
      email: `${fullName.toLowerCase().replace(/\s+/g, ".")}${i}@example.com`,
      age: Math.floor(Math.random() * 60) + 18,
      hobbies: randomHobbies,
      bio: bioTemplates[i % bioTemplates.length],
      userId: uuidv4(),
      createdAt,
    };
  });
}

// ─── PRETTY PRINT HELPER ──────────────────────────────────────────────────────
function printExplain(label, stats) {
  const stage = stats.executionStats;
  console.log(`\n${"─".repeat(60)}`);
  console.log(`📊  ${label}`);
  console.log(`${"─".repeat(60)}`);
  console.log(`  ✅  nReturned          : ${stage.nReturned}`);
  console.log(`  🔑  totalKeysExamined  : ${stage.totalKeysExamined}`);
  console.log(`  📄  totalDocsExamined  : ${stage.totalDocsExamined}`);
  console.log(`  ⏱   executionTimeMs   : ${stage.executionTimeMillis} ms`);

  // Walk the winning plan to find the index used
  let plan = stage.executionStages;
  let indexUsed = "COLLSCAN (no index)";
  while (plan) {
    if (plan.indexName) { indexUsed = plan.indexName; break; }
    plan = plan.inputStage || plan.inputStages?.[0];
  }
  console.log(`  🗂   indexUsed         : ${indexUsed}`);
}

// ─── INDEX TESTS ─────────────────────────────────────────────────────────────
async function runIndexTests() {
  // 1. Single Field Index  — name
  const nameExplain = await User.find({ name: "Alice" })
    .explain("executionStats");
  printExplain("Single Field Index  →  name = 'Alice'", nameExplain);

  // 2. Compound Index — email + age
  const compoundExplain = await User.find({ email: /example\.com$/i, age: { $gte: 25 } })
    .explain("executionStats");
  printExplain("Compound Index  →  email + age >= 25", compoundExplain);

  // 3. Multikey Index — hobbies
  const multikeyExplain = await User.find({ hobbies: "coding" })
    .explain("executionStats");
  printExplain("Multikey Index  →  hobbies = 'coding'", multikeyExplain);

  // 4. Text Index — bio  (cannot use .explain directly on $text with Mongoose query;
  //    we use the native collection)
  try {
    const textExplain = await mongoose.connection.db
      .collection("users")
      .find({ $text: { $search: "developer" } })
      .explain("executionStats");
    printExplain("Text Index  →  bio $text 'developer'", textExplain);
  } catch (e) {
    console.log("\n⚠  Text-index explain skipped:", e.message);
  }

  // 5. Hashed Index — userId  (equality lookup)
  const sampleUser = await User.findOne();
  if (sampleUser) {
    const hashedExplain = await mongoose.connection.db
      .collection("users")
      .find({ userId: sampleUser.userId })
      .explain("executionStats");
    printExplain(`Hashed Index  →  userId = '${sampleUser.userId.slice(0, 8)}…'`, hashedExplain);
  }

  // 6. TTL Index — createdAt  (range query, same field the TTL index covers)
  const cutoff = new Date(Date.now() - 180 * 86400000); // 180 days ago
  const ttlExplain = await User.find({ createdAt: { $gte: cutoff } })
    .explain("executionStats");
  printExplain("TTL Index field  →  createdAt >= 180 days ago", ttlExplain);
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
async function main() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅  Connected to MongoDB:", process.env.MONGO_URI);

    // Clear existing data
    const deleted = await User.deleteMany({});
    console.log(`🗑   Cleared ${deleted.deletedCount} existing user(s).`);

    // Insert 60 sample users
    const users = generateUsers(60);
    const inserted = await User.insertMany(users, { ordered: false });
    console.log(`🚀  Inserted ${inserted.length} users into the 'users' collection.`);

    // List all indexes
    const indexes = await User.collection.indexes();
    console.log("\n📑  Indexes on 'users' collection:");
    indexes.forEach((idx, i) =>
      console.log(`   ${i + 1}. ${idx.name}  →  ${JSON.stringify(idx.key)}`)
    );

    // Run explain() tests
    await runIndexTests();

    console.log(`\n${"═".repeat(60)}`);
    console.log("✅  Index test complete.");
    console.log(`${"═".repeat(60)}\n`);
  } catch (err) {
    console.error("❌  Error:", err.message);
  } finally {
    await mongoose.disconnect();
    console.log("🔌  Disconnected from MongoDB.");
  }
}

main();
