import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { ensureDefaultAdmin } from './utils/ensureAdmin.js';
import { Exam } from './models/Exam.js';

const SAMPLE_EXAMS = [
  {
    title: 'Data Structures & Algorithms Midterm',
    subject: 'Computer Science',
    description: 'Core algorithms, trees, stacks, and complexity analysis.',
    durationMinutes: 30,
    proctored: true,
    isPublished: true,
    questions: [
      {
        text: 'What is the worst-case time complexity of Binary Search on a sorted array of n elements?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 1,
        marks: 5,
      },
      {
        text: 'Which data structure follows the Last-In, First-Out (LIFO) principle?',
        options: ['Queue', 'Linked List', 'Stack', 'Binary Tree'],
        correctIndex: 2,
        marks: 5,
      },
      {
        text: 'Which traversal of a Binary Search Tree yields node values in sorted ascending order?',
        options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'],
        correctIndex: 1,
        marks: 5,
      },
      {
        text: 'Which HTTP status code indicates that a new resource has been successfully created?',
        options: ['200 OK', '201 Created', '400 Bad Request', '404 Not Found'],
        correctIndex: 1,
        marks: 5,
      },
      {
        text: 'In MongoDB, records are stored inside collections as:',
        options: ['Tables', 'BSON Documents', 'CSV Rows', 'XML Nodes'],
        correctIndex: 1,
        marks: 5,
      },
    ],
  },
  {
    title: 'Full-Stack Web Development Quiz',
    subject: 'Web Engineering',
    description: 'React, Express, REST APIs, and OpenCV fundamentals.',
    durationMinutes: 20,
    proctored: true,
    isPublished: true,
    questions: [
      {
        text: 'Which React hook is primarily used to manage component state in functional components?',
        options: ['useFetch', 'useState', 'useClass', 'useRouter'],
        correctIndex: 1,
        marks: 5,
      },
      {
        text: 'Which Python library will we use in Step 3 for real-time webcam face detection?',
        options: ['Matplotlib', 'OpenCV', 'Requests', 'BeautifulSoup'],
        correctIndex: 1,
        marks: 5,
      },
      {
        text: 'In Express.js, which object represents the incoming HTTP request?',
        options: ['res', 'next', 'req', 'app'],
        correctIndex: 2,
        marks: 5,
      },
    ],
  },
];

async function runSeed() {
  try {
    await connectDB(process.env.MONGO_URI);
    const admin = await ensureDefaultAdmin();

    const existingCount = await Exam.countDocuments();
    if (existingCount === 0) {
      await Exam.insertMany(
        SAMPLE_EXAMS.map((exam) => ({
          ...exam,
          createdBy: admin?._id,
        }))
      );
      console.log('Seeded 2 sample exams into MongoDB.');
    } else {
      console.log(`Database already has ${existingCount} exam(s). Skipping sample exam seed.`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

runSeed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
