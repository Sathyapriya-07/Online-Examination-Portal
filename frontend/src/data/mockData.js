// Temporary sample data for Step 1 (Frontend UI preview).
// In Step 2, these will be fetched from our Node.js + MongoDB backend API.

export const SAMPLE_EXAMS = [
  {
    id: 'cs-101',
    title: 'Data Structures & Algorithms Midterm',
    subject: 'Computer Science',
    durationMinutes: 30,
    totalMarks: 25,
    status: 'Available',
    proctored: true,
    questions: [
      {
        id: 'q1',
        text: 'What is the worst-case time complexity of Binary Search on a sorted array of n elements?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 1,
        marks: 5,
      },
      {
        id: 'q2',
        text: 'Which data structure follows the Last-In, First-Out (LIFO) principle?',
        options: ['Queue', 'Linked List', 'Stack', 'Binary Tree'],
        correctIndex: 2,
        marks: 5,
      },
      {
        id: 'q3',
        text: 'Which traversal of a Binary Search Tree yields node values in sorted ascending order?',
        options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'],
        correctIndex: 1,
        marks: 5,
      },
      {
        id: 'q4',
        text: 'Which HTTP status code indicates that a new resource has been successfully created?',
        options: ['200 OK', '201 Created', '400 Bad Request', '404 Not Found'],
        correctIndex: 1,
        marks: 5,
      },
      {
        id: 'q5',
        text: 'In MongoDB, records are stored inside collections as:',
        options: ['Tables', 'BSON Documents', 'CSV Rows', 'XML Nodes'],
        correctIndex: 1,
        marks: 5,
      },
    ],
  },
  {
    id: 'web-204',
    title: 'Full-Stack Web Development Quiz',
    subject: 'Web Engineering',
    durationMinutes: 20,
    totalMarks: 15,
    status: 'Available',
    proctored: true,
    questions: [
      {
        id: 'wq1',
        text: 'Which React hook is primarily used to manage component state in functional components?',
        options: ['useFetch', 'useState', 'useClass', 'useRouter'],
        correctIndex: 1,
        marks: 5,
      },
      {
        id: 'wq2',
        text: 'Which Python library will we use in Step 3 for real-time webcam face detection?',
        options: ['Matplotlib', 'OpenCV', 'Requests', 'BeautifulSoup'],
        correctIndex: 1,
        marks: 5,
      },
      {
        id: 'wq3',
        text: 'In Express.js, which object represents the incoming HTTP request?',
        options: ['res', 'next', 'req', 'app'],
        correctIndex: 2,
        marks: 5,
      },
    ],
  },
];

export const SAMPLE_RESULTS = [
  {
    id: 'res-1',
    examTitle: 'Database Management Systems Quiz',
    date: '2026-11-24',
    score: 22,
    totalMarks: 25,
    alerts: 0,
    status: 'Passed',
  },
  {
    id: 'res-2',
    examTitle: 'Operating Systems Fundamentals',
    date: '2026-11-18',
    score: 18,
    totalMarks: 25,
    alerts: 1,
    status: 'Passed',
  },
];

export const SAMPLE_ALERTS = [
  {
    id: 'al-1',
    studentName: 'Aarav Sharma',
    examTitle: 'Data Structures & Algorithms Midterm',
    type: 'Multiple Faces Detected',
    severity: 'High',
    timestamp: '2026-12-02 10:14:22',
  },
  {
    id: 'al-2',
    studentName: 'Priya Nair',
    examTitle: 'Data Structures & Algorithms Midterm',
    type: 'Face Absent (> 5s)',
    severity: 'Medium',
    timestamp: '2026-12-02 10:19:05',
  },
  {
    id: 'al-3',
    studentName: 'Rohan Verma',
    examTitle: 'Full-Stack Web Development Quiz',
    type: 'Face Absent (> 5s)',
    severity: 'Medium',
    timestamp: '2026-12-02 11:02:49',
  },
];
