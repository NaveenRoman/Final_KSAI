import { extractLessonTitles } from "@/lib/curriculum-parser";

/**
 * Pure client-safe chapter section definitions and topic extraction.
 * Does NOT import server-only modules (`@/lib/db`) or the 1.9MB `course-markdown-bundle.json`.
 */
export const DEFAULT_CHAPTER_SECTIONS: Record<string, Record<number, string[]>> = {
  python: {
    0: [
      "1. What is Programming?",
      "2. What is Python?",
      "3. Where Python is Used",
      "4. How Python Executes Code",
      "5. Interpreted vs Compiled Languages",
      "6. Installing Python & Setting Up VS Code",
      "7. Writing Your Very First Python Program",
    ],
    1: [
      "1. Installing Python, Running Scripts, and Using an IDE/REPL",
      "2. Variables, Naming Conventions & Dynamic Typing",
      "3. Numeric Data Types, Arithmetic Operations, and Precision",
      "4. Strings, Immutability, Indexing, Slicing, and String Methods",
      "5. Type Conversion, Booleans, and Truthiness",
    ],
    2: [
      "1. if, elif, else Statements, Nested Conditions, and Ternary Operator",
      "2. Logical Operators, Short-Circuit Evaluation, and Comparison Chaining",
      "3. while Loops, Infinite Loops, and Break/Continue Flow Control",
      "4. for Loops, the range() Function, and Iterating Over Sequences",
      "5. Nested Loops, Loop-Else Clauses, and the pass Statement",
    ],
    3: [
      "1. Function Definition, Return Values, and Scope",
      "2. Positional, Keyword, Default, and Arbitrary Arguments (*args, **kwargs)",
      "3. Lambda Functions, First-Class Functions, and Higher-Order Functions",
      "4. Recursion, Base Cases, and the Call Stack",
      "5. Docstrings, Type Hints, and Function Annotations",
    ],
    4: [
      "1. Lists: Creation, Indexing, Slicing, and In-Place Mutations",
      "2. List Methods, Comprehensions, and Multi-Dimensional Lists",
      "3. Tuples: Immutability, Packing, Unpacking, and Named Tuples",
      "4. Sets: Hashability, Mathematical Set Operations, and Frozensets",
      "5. Dictionaries: Key-Value Architecture, Hashing, and Dict Comprehensions",
    ],
  },
  c: {
    0: [
      "1. What is C, and Where is it Used?",
      "2. Installing a Compiler and Editor/IDE",
      "3. Writing, Compiling, and Running a Program",
      "4. Understanding Errors and Warnings",
      "5. Your First Program: \"Hello, World!\"",
    ],
    1: [
      "1.1 Structure of a C Program",
      "1.2 Variables, Data Types, and Constants",
      "1.3 Input and Output",
      "1.4 Operators and Expressions",
    ],
    2: [
      "2.1 Conditional Statements",
      "2.2 Loops",
      "2.3 Basic Problem Solving",
      "2.4 Real-World Applications & Interview Corner",
    ],
    3: [
      "3.1 Function Basics",
      "3.2 Scope",
      "3.3 Recursion",
    ],
    4: [
      "4.1 One-Dimensional Arrays",
      "4.2 Two-Dimensional Arrays",
      "4.3 Strings",
    ],
    5: [
      "5.1 Pointer Fundamentals",
      "5.2 Pointers and Arrays",
      "5.3 Pointers and Functions",
    ],
    6: [
      "6.1 Understanding Memory (RAM)",
      "6.2 Dynamic Memory Allocation (DMA)",
      "6.3 Memory Leaks & Dangling Pointers",
    ],
    7: [
      "7.1 Structures",
      "7.2 Unions",
      "7.3 Enumerations",
    ],
    8: [
      "8.1 File Basics",
      "8.2 Text File I/O",
      "8.3 Binary File I/O",
      "8.4 Visual Learning - Diagrams",
    ],
    9: [
      "9.1 The C Compilation Process",
      "9.2 The C Preprocessor",
      "9.3 Conditional Compilation",
      "9.4 Header Files",
      "9.5 Multi-file Programs",
      "9.6 Storage Classes (Deep Dive)",
      "9.7 Bitwise Operators",
      "9.8 Error Handling & Defensive Programming",
    ],
    10: [
      "10.1 Complete C Revision",
      "10.2 Frequently Asked Interview Questions",
      "10.3 Common Coding Patterns",
      "10.4 Common Bugs and Debugging",
      "10.5 Debugging Techniques",
      "10.6 Coding Best Practices",
    ],
  },
  cpp: {
    1: [
      "1. C++ Origins, Ecosystem, and Use Cases",
      "2. The Compilation Pipeline (Preprocessing, Compiling, Assembling, Linking)",
      "3. Anatomy of a C++ Program and Entry Points",
      "4. Build Systems and Modern Toolchains",
    ],
    2: [
      "1. Fundamental Types and Literal Representations",
      "2. Variables, Scope, and Const Qualifier",
      "3. Operators, Expressions, and Type Conversions",
      "4. Conditional Branching and Switch Statements",
      "5. Iteration Constructs and Loop Optimization",
    ],
    3: [
      "1. Function Declarations, Definitions, and Inlining",
      "2. Pass-by-Value vs Pass-by-Reference",
      "3. Function Overloading and Name Mangling",
      "4. Default Arguments and Recursive Functions",
      "5. Lambdas and Trailing Return Types",
    ],
    4: [
      "1. Address-of and Dereference Operators",
      "2. Pointer Arithmetic and Array Decay",
      "3. Null Pointers and Void Pointers",
      "4. Pointers to Pointers and Const Pointers",
      "5. Function Pointers and Type Aliases",
    ],
    5: [
      "1. Heap vs Stack Memory Allocation",
      "2. new and delete Operators",
      "3. Dynamically Allocated Arrays and delete[]",
      "4. Dangling Pointers, Memory Leaks, and std::nothrow",
      "5. C++ Reference Semantics and Binding Rules",
    ],
    6: [
      "1. Class Definitions, Encapsulation, and Struct Comparison",
      "2. Access Specifiers: Private, Public, Protected",
      "3. Constructors, Destructors, and Member Initializer Lists",
      "4. this Pointer and Const Member Functions",
      "5. Static Members and Friend Functions",
    ],
    7: [
      "1. Single, Multiple, and Hierarchical Inheritance",
      "2. Access Specifier Adjustments in Derived Classes",
      "3. Virtual Functions, Dynamic Binding, and VTable Mechanism",
      "4. Pure Virtual Functions and Abstract Classes",
      "5. Virtual Destructors and Dynamic Casting",
    ],
    8: [
      "1. Arithmetic, Comparison, and Stream Operator Overloading",
      "2. Subscript [] and Function Call () Operators",
      "3. The Rule of Three vs Rule of Five",
      "4. Move Semantics and Rvalue References (&&)",
      "5. Copy-and-Swap Idiom",
    ],
    9: [
      "1. Function Templates and Type Deductions",
      "2. Class Templates and Template Specialization",
      "3. Non-Type Template Parameters",
      "4. SFINAE and C++20 Concepts",
      "5. Variadic Templates and Fold Expressions",
    ],
    10: [
      "1. STL Architecture: Containers, Iterators, and Algorithms",
      "2. Sequence Containers: std::vector, std::deque, std::list",
      "3. Associative Containers: std::set, std::map, and Multi-Variants",
      "4. Unordered Containers and Hash Table Mechanics",
      "5. Container Adapters: std::stack, std::queue, std::priority_queue",
    ],
    11: [
      "1. Iterator Categories and Iterator Invalidation",
      "2. Sorting, Searching, and Partitioning Algorithms",
      "3. Modifying and Non-Modifying Sequence Operations",
      "4. Functors, std::function, and Predicate Lambdas",
      "5. Modern C++20 Ranges and Views Pipeline",
    ],
    12: [
      "1. Exception Mechanics: throw, try, and catch",
      "2. Standard Exception Hierarchy (<stdexcept>)",
      "3. RAII (Resource Acquisition Is Initialization)",
      "4. Smart Pointers: std::unique_ptr, std::shared_ptr, std::weak_ptr",
      "5. Exception Safety Guarantees and noexcept Specifier",
    ],
    13: [
      "1. Stream Classes Architecture (iostream, fstream, sstream)",
      "2. Formatted Output and Stream Manipulators",
      "3. File Reading, Writing, and State Flags",
      "4. Binary File Operations and Serialization",
      "5. String Streams and Custom Stream Operators",
    ],
    14: [
      "1. Threads and Concurrency: std::thread and std::jthread",
      "2. Mutexes, Locks, and Race Conditions",
      "3. Condition Variables and Thread Synchronization",
      "4. Atomic Operations and Memory Models",
      "5. Asynchronous Tasks with std::async and std::future",
    ],
    15: [
      "1. C++11/14/17/20 Modern Feature Evolution",
      "2. Auto Type Deduction and decltype",
      "3. Structured Binding and If-Init Statements",
      "4. Modules and Coroutines in C++20",
      "5. Performance Profiling, Cache Locality, and Best Practices",
    ],
  },
  java: {
    0: [
      "1. Introduction to Java and JVM Architecture",
      "2. Java Syntax & First Program",
      "3. Variables and Primitive Data Types",
      "4. Operators & Expressions",
    ],
    1: [
      "1. Control Flow: If-Else and Switch",
      "2. Loops in Java: For, While, Do-While",
      "3. Methods and Scope",
      "4. Arrays and String Manipulation",
    ],
  },
};

export function extractClientChapterTopics(
  courseSlug: string,
  chapterOrder: number,
  markdownContent?: string | null
): string[] {
  const normSlug = courseSlug.toLowerCase();
  if (markdownContent && markdownContent.trim().length > 100) {
    const extracted = extractLessonTitles(markdownContent, chapterOrder);
    if (extracted.length > 0) return extracted;
  }

  const predefined = DEFAULT_CHAPTER_SECTIONS[normSlug]?.[chapterOrder];
  if (predefined && predefined.length > 0) {
    return predefined;
  }

  return [
    "1. Introduction & Overview",
    "2. Core Concepts & Syntax",
    "3. Practical Applications & Examples",
    "4. Advanced Considerations & Best Practices",
  ];
}
