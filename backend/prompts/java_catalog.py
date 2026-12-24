# -*- coding: utf-8 -*-
"""
Codenthra AI Dictator - Dedicated Java 9-Tier Pedagogical Engine
Provides 9 structurally, algorithmically, and architecturally distinct implementations
for ANY Java topic across:
- 3 Categories: BEGINNER, INTERMEDIATE, ADVANCED
- 3 Practice Levels: LEVEL 1, LEVEL 2, LEVEL 3

Total: 9 unique programs per topic.
ZERO generic arithmetic fallback.
100% Valid, compilable Java (public class Main, default package).
"""

import re
from typing import Dict, List, Tuple, Any, Optional

def normalize_java_topic(project: str) -> str:
    p = (project or "").lower().strip()
    if any(term in p for term in ["jvm", "jdk", "environment", "platform info", "hello world", "console output", "print"]):
        return "dynamic_topic"
    if "stack" in p: return "stack"
    if "queue" in p: return "queue"
    if "linked" in p and "list" in p: return "linked_list"
    if any(term in p for term in ["loop", "for loop", "while", "do-while", "iteration"]) or bool(re.search(r"\b(for\s+loop|for)\b", p)): return "loop"
    if "array" in p and "list" not in p and "2d" not in p and "matrix" not in p: return "array"
    if any(term in p for term in ["oop", "inherit", "polymorph", "abstract", "encapsul"]) or bool(re.search(r"\b(classes|objects?)\b", p)): return "oop"
    if any(term in p for term in ["exception", "error", "try", "catch"]): return "exception_handling"
    if any(term in p for term in ["thread", "concurren", "async", "runnable"]): return "multithreading"
    if "file" in p or "stream" in p or "reader" in p or "writer" in p or "i/o" in p or bool(re.search(r"\bio\b", p)): return "file_handling"
    if "recursi" in p: return "recursion"
    if any(term in p for term in ["hashmap", "map", "dict"]): return "hashmap"
    if any(term in p for term in ["arraylist", "list", "collection"]): return "collections"
    if "string" in p or "text" in p or "substr" in p: return "string"
    if "search" in p or "binary search" in p or "bsearch" in p: return "searching"
    if "sort" in p: return "sorting"
    if "tree" in p or "bst" in p: return "tree"
    if "graph" in p or "bfs" in p or "dfs" in p: return "graph"
    if "generic" in p or "template" in p: return "generics"
    if "interface" in p: return "interface"
    if "jdbc" in p or "database" in p: return "jdbc"
    if "matrix" in p or "2d" in p or "grid" in p: return "matrix"
    return "dynamic_topic"


# =========================================================================
# 1. STACK (9 GENUINELY DIFFERENT JAVA PROGRAMS)
# =========================================================================

def get_java_stack(category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    if category == "beginner":
        if sub_lvl == "1":
            code = (
                "import java.util.Stack;\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        Stack<Integer> stack = new Stack<>();\n"
                "        System.out.println(\"=== Java Stack Push and Pop (Beginner L1) ===\");\n"
                "        stack.push(10);\n"
                "        stack.push(20);\n"
                "        stack.push(30);\n"
                "        System.out.println(\"Top element: \" + stack.peek());\n"
                "        System.out.println(\"Popped element: \" + stack.pop());\n"
                "        System.out.println(\"Remaining stack: \" + stack);\n"
                "    }\n"
                "}\n"
            )
            return "Stack Push and Pop", ["Stack Initialization", "Push Elements", "Peek and Pop", "Display State"], code
        elif sub_lvl == "2":
            code = (
                "import java.util.Stack;\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        Stack<String> undoHistory = new Stack<>();\n"
                "        System.out.println(\"=== Text Editor Undo Stack (Beginner L2) ===\");\n"
                "        undoHistory.push(\"Type 'Hello'\");\n"
                "        undoHistory.push(\"Type 'World'\");\n"
                "        System.out.println(\"Current stack size: \" + undoHistory.size());\n"
                "        System.out.println(\"Last action: \" + undoHistory.peek());\n"
                "        System.out.println(\"Undoing: \" + undoHistory.pop());\n"
                "        System.out.println(\"Is history empty? \" + undoHistory.isEmpty());\n"
                "    }\n"
                "}\n"
            )
            return "Stack Inspection & Undo", ["History Stack", "Push Actions", "Size & Empty Queries", "LIFO Undo Action"], code
        else: # L3
            code = (
                "import java.util.Stack;\n\n"
                "public class Main {\n"
                "    public static String reverseString(String text) {\n"
                "        Stack<Character> stack = new Stack<>();\n"
                "        for (char ch : text.toCharArray()) {\n"
                "            stack.push(ch);\n"
                "        }\n"
                "        StringBuilder reversed = new StringBuilder();\n"
                "        while (!stack.isEmpty()) {\n"
                "            reversed.append(stack.pop());\n"
                "        }\n"
                "        return reversed.toString();\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== String Reversal using Stack (Beginner L3) ===\");\n"
                "        String word = \"KnowledgeStream\";\n"
                "        System.out.println(\"Original: \" + word);\n"
                "        System.out.println(\"Reversed: \" + reverseString(word));\n"
                "    }\n"
                "}\n"
            )
            return "Stack Application: String Reversal", ["Character Stack", "Push String Characters", "Pop and Reconstruct", "Output Inverted String"], code
    elif category == "intermediate":
        if sub_lvl == "1":
            code = (
                "class ArrayStack {\n"
                "    private int[] data;\n"
                "    private int top;\n"
                "    public ArrayStack(int capacity) {\n"
                "        data = new int[capacity];\n"
                "        top = -1;\n"
                "    }\n"
                "    public void push(int val) {\n"
                "        if (top == data.length - 1) throw new IllegalStateException(\"Stack Overflow\");\n"
                "        data[++top] = val;\n"
                "    }\n"
                "    public int pop() {\n"
                "        if (top == -1) throw new IllegalStateException(\"Stack Underflow\");\n"
                "        return data[top--];\n"
                "    }\n"
                "    public int peek() { return data[top]; }\n"
                "    public boolean isEmpty() { return top == -1; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Custom Array-Based Stack (Intermediate L1) ===\");\n"
                "        ArrayStack stack = new ArrayStack(5);\n"
                "        stack.push(100); stack.push(200); stack.push(300);\n"
                "        System.out.println(\"Top element: \" + stack.peek());\n"
                "        System.out.println(\"Popped: \" + stack.pop());\n"
                "        System.out.println(\"New top: \" + stack.peek());\n"
                "    }\n"
                "}\n"
            )
            return "Custom ArrayStack Implementation", ["Array Buffer Setup", "Pointer Incrementation", "Overflow & Underflow Guard", "Manual Stack Verification"], code
        elif sub_lvl == "2":
            code = (
                "import java.util.Stack;\n\n"
                "public class Main {\n"
                "    public static boolean isBalanced(String expr) {\n"
                "        Stack<Character> stack = new Stack<>();\n"
                "        for (char ch : expr.toCharArray()) {\n"
                "            if (ch == '(' || ch == '{' || ch == '[') {\n"
                "                stack.push(ch);\n"
                "            } else if (ch == ')' || ch == '}' || ch == ']') {\n"
                "                if (stack.isEmpty()) return false;\n"
                "                char top = stack.pop();\n"
                "                if ((ch == ')' && top != '(') ||\n"
                "                    (ch == '}' && top != '{') ||\n"
                "                    (ch == ']' && top != '[')) return false;\n"
                "            }\n"
                "        }\n"
                "        return stack.isEmpty();\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Balanced Parentheses Checker (Intermediate L2) ===\");\n"
                "        String valid = \"{[()]}\";\n"
                "        String invalid = \"{[(])}\";\n"
                "        System.out.println(valid + \" balanced? \" + isBalanced(valid));\n"
                "        System.out.println(invalid + \" balanced? \" + isBalanced(invalid));\n"
                "    }\n"
                "}\n"
            )
            return "Balanced Parentheses Checker", ["Bracket Stream Parser", "Push Opening Delimiters", "Match Closing Delimiters", "Validation Output"], code
        else: # L3
            code = (
                "import java.util.Stack;\n\n"
                "public class Main {\n"
                "    public static int evaluatePostfix(String expr) {\n"
                "        Stack<Integer> stack = new Stack<>();\n"
                "        for (String token : expr.split(\" \")) {\n"
                "            if (token.equals(\"+\")) stack.push(stack.pop() + stack.pop());\n"
                "            else if (token.equals(\"*\")) stack.push(stack.pop() * stack.pop());\n"
                "            else if (token.equals(\"-\")) {\n"
                "                int b = stack.pop(), a = stack.pop();\n"
                "                stack.push(a - b);\n"
                "            } else if (token.equals(\"/\")) {\n"
                "                int b = stack.pop(), a = stack.pop();\n"
                "                stack.push(a / b);\n"
                "            } else {\n"
                "                stack.push(Integer.parseInt(token));\n"
                "            }\n"
                "        }\n"
                "        return stack.pop();\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Postfix (RPN) Expression Evaluator (Intermediate L3) ===\");\n"
                "        String expression = \"5 3 + 2 * 4 -\";\n"
                "        System.out.println(\"Expression: \" + expression);\n"
                "        System.out.println(\"Evaluated Result: \" + evaluatePostfix(expression));\n"
                "    }\n"
                "}\n"
            )
            return "Postfix RPN Evaluator", ["Tokenize RPN String", "Operand Push Routine", "Operator Binary Reduction", "Final Computed Value"], code
    else: # advanced
        if sub_lvl == "1":
            code = (
                "import java.util.Stack;\n\n"
                "class MinStack {\n"
                "    private Stack<Integer> valStack = new Stack<>();\n"
                "    private Stack<Integer> minStack = new Stack<>();\n"
                "    public void push(int val) {\n"
                "        valStack.push(val);\n"
                "        if (minStack.isEmpty() || val <= minStack.peek()) minStack.push(val);\n"
                "    }\n"
                "    public int pop() {\n"
                "        int popped = valStack.pop();\n"
                "        if (popped == minStack.peek()) minStack.pop();\n"
                "        return popped;\n"
                "    }\n"
                "    public int getMin() { return minStack.peek(); }\n"
                "    public int top() { return valStack.peek(); }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Constant Time O(1) MinStack (Advanced L1) ===\");\n"
                "        MinStack ms = new MinStack();\n"
                "        ms.push(15); ms.push(10); ms.push(20); ms.push(8);\n"
                "        System.out.println(\"Current Minimum: \" + ms.getMin());\n"
                "        ms.pop();\n"
                "        System.out.println(\"Minimum after popping 8: \" + ms.getMin());\n"
                "    }\n"
                "}\n"
            )
            return "Constant Time MinStack", ["Dual Stack Design", "Synchronized Min Tracking", "O(1) GetMin Query", "Invariant Verification"], code
        elif sub_lvl == "2":
            code = (
                "import java.util.Stack;\n\n"
                "public class Main {\n"
                "    private static int precedence(char ch) {\n"
                "        if (ch == '+' || ch == '-') return 1;\n"
                "        if (ch == '*' || ch == '/') return 2;\n"
                "        if (ch == '^') return 3;\n"
                "        return -1;\n"
                "    }\n"
                "    public static String infixToPostfix(String expression) {\n"
                "        StringBuilder result = new StringBuilder();\n"
                "        Stack<Character> stack = new Stack<>();\n"
                "        for (int i = 0; i < expression.length(); i++) {\n"
                "            char c = expression.charAt(i);\n"
                "            if (Character.isLetterOrDigit(c)) {\n"
                "                result.append(c);\n"
                "            } else if (c == '(') {\n"
                "                stack.push(c);\n"
                "            } else if (c == ')') {\n"
                "                while (!stack.isEmpty() && stack.peek() != '(') {\n"
                "                    result.append(stack.pop());\n"
                "                }\n"
                "                if (!stack.isEmpty()) stack.pop();\n"
                "            } else {\n"
                "                while (!stack.isEmpty() && precedence(c) <= precedence(stack.peek())) {\n"
                "                    result.append(stack.pop());\n"
                "                }\n"
                "                stack.push(c);\n"
                "            }\n"
                "        }\n"
                "        while (!stack.isEmpty()) {\n"
                "            result.append(stack.pop());\n"
                "        }\n"
                "        return result.toString();\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Infix to Postfix Expression Converter (Advanced L2) ===\");\n"
                "        String infix = \"A+(B*C-(D/E^F)*G)*H\";\n"
                "        System.out.println(\"Infix Expression:   \" + infix);\n"
                "        System.out.println(\"Postfix Expression: \" + infixToPostfix(infix));\n"
                "    }\n"
                "}\n"
            )
            return "Infix to Postfix Expression Converter", ["Operator Precedence Hierarchy", "Infix Scan & Delimiter Push", "Operator Stack Reduction", "Postfix String Construction"], code
        else: # L3
            code = (
                "import java.util.Stack;\n\n"
                "interface EditorCommand {\n"
                "    void execute();\n"
                "    void undo();\n"
                "}\n\n"
                "class Document {\n"
                "    private StringBuilder content = new StringBuilder();\n"
                "    public void append(String text) { content.append(text); }\n"
                "    public void deleteLast(int length) {\n"
                "        int start = content.length() - length;\n"
                "        if (start >= 0) content.delete(start, content.length());\n"
                "    }\n"
                "    public String getText() { return content.toString(); }\n"
                "}\n\n"
                "class InsertTextCommand implements EditorCommand {\n"
                "    private Document doc;\n"
                "    private String text;\n"
                "    public InsertTextCommand(Document d, String t) { doc = d; text = t; }\n"
                "    public void execute() { doc.append(text); }\n"
                "    public void undo() { doc.deleteLast(text.length()); }\n"
                "}\n\n"
                "class UndoManager {\n"
                "    private Stack<EditorCommand> undoStack = new Stack<>();\n"
                "    public void executeCommand(EditorCommand cmd) {\n"
                "        cmd.execute();\n"
                "        undoStack.push(cmd);\n"
                "    }\n"
                "    public void undo() {\n"
                "        if (!undoStack.isEmpty()) undoStack.pop().undo();\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Multi-Class Command Pattern Undo Stack (Advanced L3) ===\");\n"
                "        Document doc = new Document();\n"
                "        UndoManager manager = new UndoManager();\n"
                "        manager.executeCommand(new InsertTextCommand(doc, \"Hello \"));\n"
                "        manager.executeCommand(new InsertTextCommand(doc, \"World!\"));\n"
                "        System.out.println(\"Document text: \" + doc.getText());\n"
                "        manager.undo();\n"
                "        System.out.println(\"After 1 Undo:  \" + doc.getText());\n"
                "        manager.undo();\n"
                "        System.out.println(\"After 2 Undos: '\" + doc.getText() + \"'\");\n"
                "    }\n"
                "}\n"
            )
            return "Command Pattern Undo Stack", ["Editor Command Interface", "Document State Receiver", "UndoManager Command Stack", "Execute and Undo Execution"], code


# =========================================================================
# 2. ARRAY (9 GENUINELY DIFFERENT JAVA PROGRAMS)
# =========================================================================

def get_java_array(category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    if category == "beginner":
        if sub_lvl == "1":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        int[] scores = {85, 92, 78, 90, 88};\n"
                "        System.out.println(\"=== 1D Array Traversal & Sum (Beginner L1) ===\");\n"
                "        int total = 0;\n"
                "        for (int i = 0; i < scores.length; i++) {\n"
                "            System.out.println(\"Score [\" + i + \"]: \" + scores[i]);\n"
                "            total += scores[i];\n"
                "        }\n"
                "        double average = (double) total / scores.length;\n"
                "        System.out.println(\"Total: \" + total + \" | Average: \" + average);\n"
                "    }\n"
                "}\n"
            )
            return "Array Traversal & Average", ["Declare Array", "Iterate Elements", "Accumulate Sum", "Calculate Average"], code
        elif sub_lvl == "2":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        int[] numbers = {45, 12, 89, 23, 67, 5, 99, 34};\n"
                "        System.out.println(\"=== Array Min/Max Search (Beginner L2) ===\");\n"
                "        int min = numbers[0];\n"
                "        int max = numbers[0];\n"
                "        for (int i = 1; i < numbers.length; i++) {\n"
                "            if (numbers[i] < min) min = numbers[i];\n"
                "            if (numbers[i] > max) max = numbers[i];\n"
                "        }\n"
                "        System.out.println(\"Minimum value: \" + min);\n"
                "        System.out.println(\"Maximum value: \" + max);\n"
                "    }\n"
                "}\n"
            )
            return "Array Min/Max Search", ["Initialize Extremes", "Single-Pass Comparison", "Track Min and Max", "Display Results"], code
        else: # L3
            code = (
                "import java.util.Arrays;\n\n"
                "public class Main {\n"
                "    public static void reverse(int[] arr) {\n"
                "        int left = 0, right = arr.length - 1;\n"
                "        while (left < right) {\n"
                "            int temp = arr[left];\n"
                "            arr[left] = arr[right];\n"
                "            arr[right] = temp;\n"
                "            left++; right--;\n"
                "        }\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== In-Place Array Reversal (Beginner L3) ===\");\n"
                "        int[] values = {10, 20, 30, 40, 50};\n"
                "        System.out.println(\"Before reversal: \" + Arrays.toString(values));\n"
                "        reverse(values);\n"
                "        System.out.println(\"After reversal:  \" + Arrays.toString(values));\n"
                "    }\n"
                "}\n"
            )
            return "In-Place Array Reversal", ["Two-Pointer Setup", "Element Swapping", "Pointer Convergence", "Output Inverted Array"], code
    elif category == "intermediate":
        if sub_lvl == "1":
            code = (
                "public class Main {\n"
                "    public static void countFrequencies(int[] arr) {\n"
                "        boolean[] visited = new boolean[arr.length];\n"
                "        for (int i = 0; i < arr.length; i++) {\n"
                "            if (visited[i]) continue;\n"
                "            int count = 1;\n"
                "            for (int j = i + 1; j < arr.length; j++) {\n"
                "                if (arr[i] == arr[j]) {\n"
                "                    visited[j] = true;\n"
                "                    count++;\n"
                "                }\n"
                "            }\n"
                "            System.out.println(\"Element \" + arr[i] + \" occurs \" + count + \" times\");\n"
                "        }\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Array Element Frequency Counter (Intermediate L1) ===\");\n"
                "        int[] data = {2, 3, 2, 5, 8, 3, 2, 5};\n"
                "        countFrequencies(data);\n"
                "    }\n"
                "}\n"
            )
            return "Element Frequency Counter", ["Visited Tracking Array", "Nested Duplicate Search", "Count Occurrences", "Frequency Report"], code
        elif sub_lvl == "2":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        int[][] matrix = {\n"
                "            {1, 2, 3},\n"
                "            {4, 5, 6},\n"
                "            {7, 8, 9}\n"
                "        };\n"
                "        System.out.println(\"=== 2D Matrix Diagonal & Row Sums (Intermediate L2) ===\");\n"
                "        int diagSum = 0;\n"
                "        for (int r = 0; r < matrix.length; r++) {\n"
                "            int rowSum = 0;\n"
                "            for (int c = 0; c < matrix[r].length; c++) {\n"
                "                rowSum += matrix[r][c];\n"
                "                if (r == c) diagSum += matrix[r][c];\n"
                "            }\n"
                "            System.out.println(\"Row [\" + r + \"] Sum: \" + rowSum);\n"
                "        }\n"
                "        System.out.println(\"Primary Diagonal Sum: \" + diagSum);\n"
                "    }\n"
                "}\n"
            )
            return "2D Matrix Grid Calculations", ["2D Array Declaration", "Nested Row-Col Loops", "Row Summation", "Primary Diagonal Calculation"], code
        else: # L3
            code = (
                "import java.util.Arrays;\n\n"
                "public class Main {\n"
                "    public static int[] twoSumSorted(int[] arr, int target) {\n"
                "        int left = 0, right = arr.length - 1;\n"
                "        while (left < right) {\n"
                "            int sum = arr[left] + arr[right];\n"
                "            if (sum == target) return new int[]{left, right};\n"
                "            else if (sum < target) left++;\n"
                "            else right--;\n"
                "        }\n"
                "        return new int[]{-1, -1};\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Two-Sum on Sorted Array (Intermediate L3) ===\");\n"
                "        int[] sorted = {2, 7, 11, 15, 20};\n"
                "        int target = 18;\n"
                "        int[] indices = twoSumSorted(sorted, target);\n"
                "        System.out.println(\"Target \" + target + \" found at indices: \" + Arrays.toString(indices));\n"
                "    }\n"
                "}\n"
            )
            return "Two-Sum with Two Pointers", ["Sorted Input Array", "Boundary Pointer Comparison", "Binary Directional Step", "Result Indices"], code
    else: # advanced
        if sub_lvl == "1":
            code = (
                "class DynamicIntArray {\n"
                "    private int[] data;\n"
                "    private int size;\n"
                "    public DynamicIntArray(int initialCap) {\n"
                "        data = new int[initialCap];\n"
                "        size = 0;\n"
                "    }\n"
                "    public void add(int val) {\n"
                "        if (size == data.length) grow();\n"
                "        data[size++] = val;\n"
                "    }\n"
                "    private void grow() {\n"
                "        int[] next = new int[data.length * 2];\n"
                "        System.arraycopy(data, 0, next, 0, data.length);\n"
                "        data = next;\n"
                "    }\n"
                "    public int get(int idx) { return data[idx]; }\n"
                "    public int size() { return size; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Custom Dynamic Resizable Array (Advanced L1) ===\");\n"
                "        DynamicIntArray list = new DynamicIntArray(2);\n"
                "        list.add(10); list.add(20); list.add(30); list.add(40);\n"
                "        System.out.println(\"Dynamic array size: \" + list.size());\n"
                "        for (int i = 0; i < list.size(); i++) System.out.print(list.get(i) + \" \");\n"
                "        System.out.println();\n"
                "    }\n"
                "}\n"
            )
            return "Custom Dynamic Resizable Array", ["Dynamic Buffer Class", "Geometric Array Growth", "ArrayCopy Migration", "Element Indexing"], code
        elif sub_lvl == "2":
            code = (
                "public class Main {\n"
                "    public static int maxSubarraySum(int[] arr) {\n"
                "        int maxSoFar = arr[0];\n"
                "        int currentMax = arr[0];\n"
                "        for (int i = 1; i < arr.length; i++) {\n"
                "            currentMax = Math.max(arr[i], currentMax + arr[i]);\n"
                "            maxSoFar = Math.max(maxSoFar, currentMax);\n"
                "        }\n"
                "        return maxSoFar;\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Kadane's Algorithm: Max Subarray Sum (Advanced L2) ===\");\n"
                "        int[] nums = {-2, 1, -3, 4, -1, 2, 1, -5, 4};\n"
                "        int maxSum = maxSubarraySum(nums);\n"
                "        System.out.println(\"Maximum contiguous subarray sum: \" + maxSum);\n"
                "    }\n"
                "}\n"
            )
            return "Kadane's Algorithm for Max Subarray", ["Subarray State Variables", "Greedy Max Selection", "Global Maximum Tracking", "Optimal O(N) Output"], code
        else: # L3
            code = (
                "public class Main {\n"
                "    public static void rotate90Clockwise(int[][] matrix) {\n"
                "        int n = matrix.length;\n"
                "        // Step 1: Transpose matrix\n"
                "        for (int i = 0; i < n; i++) {\n"
                "            for (int j = i + 1; j < n; j++) {\n"
                "                int temp = matrix[i][j];\n"
                "                matrix[i][j] = matrix[j][i];\n"
                "                matrix[j][i] = temp;\n"
                "            }\n"
                "        }\n"
                "        // Step 2: Reverse each row\n"
                "        for (int i = 0; i < n; i++) {\n"
                "            for (int j = 0; j < n / 2; j++) {\n"
                "                int temp = matrix[i][j];\n"
                "                matrix[i][j] = matrix[i][n - 1 - j];\n"
                "                matrix[i][n - 1 - j] = temp;\n"
                "            }\n"
                "        }\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== In-Place Matrix 90-Degree Rotation (Advanced L3) ===\");\n"
                "        int[][] grid = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};\n"
                "        rotate90Clockwise(grid);\n"
                "        for (int[] row : grid) {\n"
                "            for (int val : row) System.out.print(val + \" \");\n"
                "            System.out.println();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "In-Place Matrix Rotation", ["Matrix Transposition", "Row Reversal Loop", "In-Place Swapping", "Rotated Matrix Display"], code


# =========================================================================
# 3. LOOP (9 GENUINELY DIFFERENT JAVA PROGRAMS)
# =========================================================================

def get_java_loop(category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    if category == "beginner":
        if sub_lvl == "1":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== For Loop Counting & Step Increments (Beginner L1) ===\");\n"
                "        int sum = 0;\n"
                "        for (int i = 2; i <= 20; i += 2) {\n"
                "            System.out.print(i + \" \");\n"
                "            sum += i;\n"
                "        }\n"
                "        System.out.println(\"\\nSum of even numbers up to 20: \" + sum);\n"
                "    }\n"
                "}\n"
            )
            return "For Loop Counting", ["For Loop Header", "Step Increment", "Cumulative Sum", "Terminal Output"], code
        elif sub_lvl == "2":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== While Loop: Sum of Digits (Beginner L2) ===\");\n"
                "        int number = 9482;\n"
                "        int temp = number;\n"
                "        int digitSum = 0;\n"
                "        while (temp > 0) {\n"
                "            int digit = temp % 10;\n"
                "            digitSum += digit;\n"
                "            temp /= 10;\n"
                "        }\n"
                "        System.out.println(\"Original number: \" + number);\n"
                "        System.out.println(\"Sum of its digits: \" + digitSum);\n"
                "    }\n"
                "}\n"
            )
            return "While Loop Digit Extraction", ["While Loop Condition", "Modulo 10 Extraction", "Integer Division Step", "Digit Summation"], code
        else: # L3
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Do-While Interactive Menu Loop (Beginner L3) ===\");\n"
                "        int option = 1;\n"
                "        int iterations = 0;\n"
                "        do {\n"
                "            System.out.println(\"Executing menu cycle: \" + iterations);\n"
                "            iterations++;\n"
                "            if (iterations >= 3) option = 0; // Exit trigger\n"
                "        } while (option != 0);\n"
                "        System.out.println(\"Menu loop exited cleanly after \" + iterations + \" cycles.\");\n"
                "    }\n"
                "}\n"
            )
            return "Do-While Menu Simulation", ["Do Block Execution", "Post-Condition Validation", "Loop State Mutation", "Exit Termination"], code
    elif category == "intermediate":
        if sub_lvl == "1":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Nested Loops: Multiplication Table Grid (Intermediate L1) ===\");\n"
                "        int size = 5;\n"
                "        for (int i = 1; i <= size; i++) {\n"
                "            for (int j = 1; j <= size; j++) {\n"
                "                System.out.printf(\"%4d\", (i * j));\n"
                "            }\n"
                "            System.out.println();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Nested Loops Grid", ["Outer Row Loop", "Inner Column Loop", "Formatted Product", "Grid Rendering"], code
        elif sub_lvl == "2":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== For-Each with Continue & Break Filter (Intermediate L2) ===\");\n"
                "        int[] dataset = {15, -4, 22, -9, 30, 48, -1, 55, 12};\n"
                "        int processedSum = 0;\n"
                "        for (int num : dataset) {\n"
                "            if (num < 0) continue; // Skip negative numbers\n"
                "            if (num > 50) {\n"
                "                System.out.println(\"Threshold exceeded by \" + num + \", breaking.\");\n"
                "                break;\n"
                "            }\n"
                "            processedSum += num;\n"
                "            System.out.println(\"Processed valid number: \" + num);\n"
                "        }\n"
                "        System.out.println(\"Total processed sum: \" + processedSum);\n"
                "    }\n"
                "}\n"
            )
            return "For-Each with Flow Control", ["Enhanced For Loop", "Negative Filter Continue", "Threshold Break Guard", "Accumulator Output"], code
        else: # L3
            code = (
                "public class Main {\n"
                "    public static boolean isPalindrome(String s) {\n"
                "        int start = 0, end = s.length() - 1;\n"
                "        while (start < end) {\n"
                "            if (s.charAt(start) != s.charAt(end)) return false;\n"
                "            start++;\n"
                "            end--;\n"
                "        }\n"
                "        return true;\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Two-Pointer Converging Loop: Palindrome (Intermediate L3) ===\");\n"
                "        String word = \"racecar\";\n"
                "        System.out.println(\"Is '\" + word + \"' a palindrome? \" + isPalindrome(word));\n"
                "    }\n"
                "}\n"
            )
            return "Two-Pointer Converging Loop", ["Two-Pointer Indices", "Convergence While Loop", "Character Equality Check", "Boolean Verification"], code
    else: # advanced
        if sub_lvl == "1":
            code = (
                "public class Main {\n"
                "    public static int binarySearch(int[] arr, int target) {\n"
                "        int low = 0, high = arr.length - 1;\n"
                "        while (low <= high) {\n"
                "            int mid = low + (high - low) / 2;\n"
                "            if (arr[mid] == target) return mid;\n"
                "            if (arr[mid] < target) low = mid + 1;\n"
                "            else high = mid - 1;\n"
                "        }\n"
                "        return -1;\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Logarithmic Binary Search Loop (Advanced L1) ===\");\n"
                "        int[] numbers = {10, 24, 38, 49, 56, 72, 85, 99};\n"
                "        int target = 56;\n"
                "        int index = binarySearch(numbers, target);\n"
                "        System.out.println(\"Found \" + target + \" at index: \" + index);\n"
                "    }\n"
                "}\n"
            )
            return "Logarithmic Convergence Loop", ["Range Bounds", "Midpoint Calculation", "Logarithmic Subarray Narrowing", "Found Index Output"], code
        elif sub_lvl == "2":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== State Machine Parser Loop (Advanced L2) ===\");\n"
                "        String input = \"INIT:READY:RUN:PAUSE:RUN:STOP:TERMINATE\";\n"
                "        String[] tokens = input.split(\":\");\n"
                "        String currentState = \"IDLE\";\n"
                "        int step = 0;\n"
                "        while (step < tokens.length && !currentState.equals(\"STOPPED\")) {\n"
                "            String token = tokens[step++];\n"
                "            switch (token) {\n"
                "                case \"INIT\": currentState = \"INITIALIZED\"; break;\n"
                "                case \"READY\": currentState = \"READY\"; break;\n"
                "                case \"RUN\": currentState = \"RUNNING\"; break;\n"
                "                case \"PAUSE\": currentState = \"PAUSED\"; break;\n"
                "                case \"STOP\": currentState = \"STOPPED\"; break;\n"
                "            }\n"
                "            System.out.println(\"Token: \" + token + \" -> State: \" + currentState);\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "State Machine Parser Loop", ["Token Stream Array", "Switch Transition Loop", "State Mutation", "Termination Sentinel"], code
        else: # L3
            code = (
                "import java.util.Iterator;\n"
                "import java.util.NoSuchElementException;\n\n"
                "class Range implements Iterable<Integer> {\n"
                "    private int start, end, step;\n"
                "    public Range(int s, int e, int st) { start = s; end = e; step = st; }\n"
                "    public Iterator<Integer> iterator() {\n"
                "        return new Iterator<Integer>() {\n"
                "            private int current = start;\n"
                "            public boolean hasNext() { return current < end; }\n"
                "            public Integer next() {\n"
                "                if (!hasNext()) throw new NoSuchElementException();\n"
                "                int val = current;\n"
                "                current += step;\n"
                "                return val;\n"
                "            }\n"
                "        };\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Custom Iterable & Iterator Loop (Advanced L3) ===\");\n"
                "        Range customRange = new Range(5, 30, 5);\n"
                "        System.out.print(\"Custom range traversal: \");\n"
                "        for (int val : customRange) {\n"
                "            System.out.print(val + \" \");\n"
                "        }\n"
                "        System.out.println();\n"
                "    }\n"
                "}\n"
            )
            return "Custom Iterable Iterator Loop", ["Iterable Interface Implementation", "Anonymous Iterator Instance", "HasNext and Next Protocol", "ForEach Loop Integration"], code


# =========================================================================
# 4. LINKED LIST (9 GENUINELY DIFFERENT JAVA PROGRAMS)
# =========================================================================

def get_java_linked_list(category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    if category == "beginner":
        if sub_lvl == "1":
            code = (
                "class Node {\n"
                "    int data;\n"
                "    Node next;\n"
                "    Node(int d) { data = d; next = null; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Singly Linked List Node Creation & Traversal (Beginner L1) ===\");\n"
                "        Node head = new Node(10);\n"
                "        head.next = new Node(20);\n"
                "        head.next.next = new Node(30);\n"
                "        Node curr = head;\n"
                "        while (curr != null) {\n"
                "            System.out.print(curr.data + \" -> \");\n"
                "            curr = curr.next;\n"
                "        }\n"
                "        System.out.println(\"null\");\n"
                "    }\n"
                "}\n"
            )
            return "Node Structure & Traversal", ["Node Class Definition", "Link Next Pointers", "Traverse Chain", "Terminal Display"], code
        elif sub_lvl == "2":
            code = (
                "class Node {\n"
                "    int data; Node next;\n"
                "    Node(int d) { data = d; }\n"
                "}\n\n"
                "class SinglyList {\n"
                "    Node head;\n"
                "    public void append(int val) {\n"
                "        if (head == null) { head = new Node(val); return; }\n"
                "        Node curr = head;\n"
                "        while (curr.next != null) curr = curr.next;\n"
                "        curr.next = new Node(val);\n"
                "    }\n"
                "    public int search(int target) {\n"
                "        Node curr = head;\n"
                "        int idx = 0;\n"
                "        while (curr != null) {\n"
                "            if (curr.data == target) return idx;\n"
                "            curr = curr.next;\n"
                "            idx++;\n"
                "        }\n"
                "        return -1;\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Linked List Append & Search (Beginner L2) ===\");\n"
                "        SinglyList list = new SinglyList();\n"
                "        list.append(100); list.append(200); list.append(300);\n"
                "        System.out.println(\"Index of 200: \" + list.search(200));\n"
                "        System.out.println(\"Index of 500: \" + list.search(500));\n"
                "    }\n"
                "}\n"
            )
            return "Tail Append & Search", ["SinglyList Wrapper Class", "Tail Insertion Traversal", "Sequential Linear Search", "Index Resolution"], code
        else: # L3
            code = (
                "class Node {\n"
                "    int data; Node next;\n"
                "    Node(int d) { data = d; }\n"
                "}\n\n"
                "class ManagedList {\n"
                "    Node head;\n"
                "    public void insert(int val) {\n"
                "        Node n = new Node(val);\n"
                "        n.next = head;\n"
                "        head = n;\n"
                "    }\n"
                "    public boolean delete(int target) {\n"
                "        if (head == null) return false;\n"
                "        if (head.data == target) { head = head.next; return true; }\n"
                "        Node curr = head;\n"
                "        while (curr.next != null && curr.next.data != target) curr = curr.next;\n"
                "        if (curr.next != null) {\n"
                "            curr.next = curr.next.next;\n"
                "            return true;\n"
                "        }\n"
                "        return false;\n"
                "    }\n"
                "    public void printList() {\n"
                "        Node curr = head;\n"
                "        while (curr != null) { System.out.print(curr.data + \" -> \"); curr = curr.next; }\n"
                "        System.out.println(\"null\");\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Linked List Node Deletion (Beginner L3) ===\");\n"
                "        ManagedList list = new ManagedList();\n"
                "        list.insert(30); list.insert(20); list.insert(10);\n"
                "        list.printList();\n"
                "        list.delete(20);\n"
                "        System.out.println(\"After deleting 20:\");\n"
                "        list.printList();\n"
                "    }\n"
                "}\n"
            )
            return "Node Deletion by Value", ["Insert at Head", "Search Node Predecessor", "Unlink Node Reference", "Print Updated Chain"], code
    elif category == "intermediate":
        if sub_lvl == "1":
            code = (
                "class DoublyNode {\n"
                "    int data;\n"
                "    DoublyNode prev, next;\n"
                "    DoublyNode(int d) { data = d; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Doubly Linked List Traversal (Intermediate L1) ===\");\n"
                "        DoublyNode n1 = new DoublyNode(10);\n"
                "        DoublyNode n2 = new DoublyNode(20);\n"
                "        DoublyNode n3 = new DoublyNode(30);\n"
                "        n1.next = n2; n2.prev = n1;\n"
                "        n2.next = n3; n3.prev = n2;\n"
                "        System.out.print(\"Forward: \");\n"
                "        DoublyNode curr = n1;\n"
                "        while (curr != null) { System.out.print(curr.data + \" \"); curr = curr.next; }\n"
                "        System.out.print(\"\\nBackward: \");\n"
                "        curr = n3;\n"
                "        while (curr != null) { System.out.print(curr.data + \" \"); curr = curr.prev; }\n"
                "        System.out.println();\n"
                "    }\n"
                "}\n"
            )
            return "Doubly Linked List", ["Doubly Linked Node", "Bidirectional Linking", "Forward Traversal", "Backward Traversal"], code
        elif sub_lvl == "2":
            code = (
                "class Node {\n"
                "    int data; Node next;\n"
                "    Node(int d) { data = d; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static Node reverseList(Node head) {\n"
                "        Node prev = null;\n"
                "        Node curr = head;\n"
                "        while (curr != null) {\n"
                "            Node nextTemp = curr.next;\n"
                "            curr.next = prev;\n"
                "            prev = curr;\n"
                "            curr = nextTemp;\n"
                "        }\n"
                "        return prev;\n"
                "    }\n"
                "    public static void printChain(Node head) {\n"
                "        while (head != null) { System.out.print(head.data + \" -> \"); head = head.next; }\n"
                "        System.out.println(\"null\");\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== In-Place Linked List Reversal (Intermediate L2) ===\");\n"
                "        Node head = new Node(1);\n"
                "        head.next = new Node(2); head.next.next = new Node(3); head.next.next.next = new Node(4);\n"
                "        System.out.print(\"Original: \"); printChain(head);\n"
                "        Node reversed = reverseList(head);\n"
                "        System.out.print(\"Reversed: \"); printChain(reversed);\n"
                "    }\n"
                "}\n"
            )
            return "In-Place List Reversal", ["Pointer Redirection Algorithm", "Prev, Curr, Next Pointers", "Unwind Links", "Display Inverted List"], code
        else: # L3
            code = (
                "class Node {\n"
                "    int data; Node next;\n"
                "    Node(int d) { data = d; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static Node findMiddle(Node head) {\n"
                "        if (head == null) return null;\n"
                "        Node slow = head;\n"
                "        Node fast = head;\n"
                "        while (fast != null && fast.next != null) {\n"
                "            slow = slow.next;\n"
                "            fast = fast.next.next;\n"
                "        }\n"
                "        return slow;\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Slow & Fast Pointers: Middle Node (Intermediate L3) ===\");\n"
                "        Node head = new Node(10);\n"
                "        head.next = new Node(20);\n"
                "        head.next.next = new Node(30);\n"
                "        head.next.next.next = new Node(40);\n"
                "        head.next.next.next.next = new Node(50);\n"
                "        Node middle = findMiddle(head);\n"
                "        System.out.println(\"Middle element data: \" + (middle != null ? middle.data : \"null\"));\n"
                "    }\n"
                "}\n"
            )
            return "Slow & Fast Pointer Middle", ["Two-Speed Pointers", "Double Step Leap", "Single Pass Convergence", "Middle Node Value"], code
    else: # advanced
        if sub_lvl == "1":
            code = (
                "class Node {\n"
                "    int data; Node next;\n"
                "    Node(int d) { data = d; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static boolean hasCycle(Node head) {\n"
                "        if (head == null) return false;\n"
                "        Node slow = head;\n"
                "        Node fast = head;\n"
                "        while (fast != null && fast.next != null) {\n"
                "            slow = slow.next;\n"
                "            fast = fast.next.next;\n"
                "            if (slow == fast) return true;\n"
                "        }\n"
                "        return false;\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Floyd's Tortoise and Hare Cycle Detection (Advanced L1) ===\");\n"
                "        Node n1 = new Node(1);\n"
                "        Node n2 = new Node(2);\n"
                "        Node n3 = new Node(3);\n"
                "        Node n4 = new Node(4);\n"
                "        n1.next = n2; n2.next = n3; n3.next = n4; n4.next = n2; // Loop created\n"
                "        System.out.println(\"Contains cycle? \" + hasCycle(n1));\n"
                "    }\n"
                "}\n"
            )
            return "Floyd's Cycle Detection", ["Cycle Detection Algorithm", "Slow Fast Step", "Loop Intersection Check", "Boolean Cycle Resolution"], code
        elif sub_lvl == "2":
            code = (
                "class Node {\n"
                "    int data; Node next;\n"
                "    Node(int d) { data = d; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static Node mergeSorted(Node l1, Node l2) {\n"
                "        Node dummy = new Node(0);\n"
                "        Node tail = dummy;\n"
                "        while (l1 != null && l2 != null) {\n"
                "            if (l1.data <= l2.data) { tail.next = l1; l1 = l1.next; }\n"
                "            else { tail.next = l2; l2 = l2.next; }\n"
                "            tail = tail.next;\n"
                "        }\n"
                "        tail.next = (l1 != null) ? l1 : l2;\n"
                "        return dummy.next;\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Merge Two Sorted Linked Lists (Advanced L2) ===\");\n"
                "        Node a = new Node(10); a.next = new Node(30); a.next.next = new Node(50);\n"
                "        Node b = new Node(20); b.next = new Node(40); b.next.next = new Node(60);\n"
                "        Node merged = mergeSorted(a, b);\n"
                "        while (merged != null) { System.out.print(merged.data + \" -> \"); merged = merged.next; }\n"
                "        System.out.println(\"null\");\n"
                "    }\n"
                "}\n"
            )
            return "Merge Two Sorted Lists", ["Dummy Predecessor Node", "Comparative Pointer Step", "Splice Remainder", "Sorted Unified Chain"], code
        else: # L3
            code = (
                "import java.util.HashMap;\n"
                "import java.util.Map;\n\n"
                "class LRUCache {\n"
                "    private static class DNode {\n"
                "        int key, val;\n"
                "        DNode prev, next;\n"
                "        DNode(int k, int v) { key = k; val = v; }\n"
                "    }\n"
                "    private int capacity;\n"
                "    private Map<Integer, DNode> map = new HashMap<>();\n"
                "    private DNode head = new DNode(0, 0), tail = new DNode(0, 0);\n"
                "    public LRUCache(int cap) {\n"
                "        capacity = cap;\n"
                "        head.next = tail; tail.prev = head;\n"
                "    }\n"
                "    public int get(int k) {\n"
                "        if (!map.containsKey(k)) return -1;\n"
                "        DNode node = map.get(k);\n"
                "        remove(node); insertToHead(node);\n"
                "        return node.val;\n"
                "    }\n"
                "    public void put(int k, int v) {\n"
                "        if (map.containsKey(k)) remove(map.get(k));\n"
                "        if (map.size() == capacity) {\n"
                "            map.remove(tail.prev.key);\n"
                "            remove(tail.prev);\n"
                "        }\n"
                "        DNode node = new DNode(k, v);\n"
                "        insertToHead(node);\n"
                "        map.put(k, node);\n"
                "    }\n"
                "    private void remove(DNode n) { n.prev.next = n.next; n.next.prev = n.prev; }\n"
                "    private void insertToHead(DNode n) {\n"
                "        n.next = head.next; n.next.prev = n; n.prev = head; head.next = n;\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== LRU Cache Architecture (Advanced L3) ===\");\n"
                "        LRUCache cache = new LRUCache(2);\n"
                "        cache.put(1, 100); cache.put(2, 200);\n"
                "        System.out.println(\"Get 1: \" + cache.get(1));\n"
                "        cache.put(3, 300); // evicts key 2\n"
                "        System.out.println(\"Get 2 (evicted): \" + cache.get(2));\n"
                "        System.out.println(\"Get 3: \" + cache.get(3));\n"
                "    }\n"
                "}\n"
            )
            return "LRU Cache Linked List Architecture", ["Doubly Linked DNode", "HashMap Fast Indexing", "O(1) Node Splice to Head", "Eviction Policy Verification"], code


# =========================================================================
# 5. OOP (9 GENUINELY DIFFERENT JAVA PROGRAMS)
# =========================================================================

def get_java_oop(category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    if category == "beginner":
        if sub_lvl == "1":
            code = (
                "class Vehicle {\n"
                "    private String brand;\n"
                "    private int speed;\n"
                "    public Vehicle(String b, int s) {\n"
                "        brand = b;\n"
                "        speed = s;\n"
                "    }\n"
                "    public void accelerate(int amount) { speed += amount; }\n"
                "    public String getBrand() { return brand; }\n"
                "    public int getSpeed() { return speed; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Encapsulated Class Basics (Beginner L1) ===\");\n"
                "        Vehicle car = new Vehicle(\"Toyota\", 60);\n"
                "        System.out.println(\"Car brand: \" + car.getBrand() + \" | Initial speed: \" + car.getSpeed());\n"
                "        car.accelerate(25);\n"
                "        System.out.println(\"Speed after acceleration: \" + car.getSpeed() + \" km/h\");\n"
                "    }\n"
                "}\n"
            )
            return "Encapsulated Class", ["Private Field State", "Constructor Initialization", "State Mutator Method", "Getter Field Access"], code
        elif sub_lvl == "2":
            code = (
                "class BankAccount {\n"
                "    private String accountNumber;\n"
                "    private double balance;\n"
                "    public BankAccount(String accNum, double initial) {\n"
                "        accountNumber = accNum;\n"
                "        balance = initial;\n"
                "    }\n"
                "    public void deposit(double amount) {\n"
                "        if (amount > 0) balance += amount;\n"
                "    }\n"
                "    public boolean withdraw(double amount) {\n"
                "        if (amount > 0 && amount <= balance) {\n"
                "            balance -= amount;\n"
                "            return true;\n"
                "        }\n"
                "        return false;\n"
                "    }\n"
                "    public double getBalance() { return balance; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== BankAccount Domain Model (Beginner L2) ===\");\n"
                "        BankAccount acc = new BankAccount(\"ACCT-101\", 500.0);\n"
                "        acc.deposit(250.0);\n"
                "        System.out.println(\"Balance after deposit: $\" + acc.getBalance());\n"
                "        boolean success = acc.withdraw(300.0);\n"
                "        System.out.println(\"Withdrawal of $300 successful? \" + success);\n"
                "        System.out.println(\"Final balance: $\" + acc.getBalance());\n"
                "    }\n"
                "}\n"
            )
            return "BankAccount Encapsulation", ["Account Class Definition", "Deposit Guard Validation", "Withdrawal Boundary Check", "Balance Getter"], code
        else: # L3
            code = (
                "class Course {\n"
                "    private String courseName;\n"
                "    private int credits;\n"
                "    public Course(String name, int cred) { courseName = name; credits = cred; }\n"
                "    public String getName() { return courseName; }\n"
                "    public int getCredits() { return credits; }\n"
                "}\n\n"
                "class Student {\n"
                "    private String name;\n"
                "    private Course enrolledCourse;\n"
                "    public Student(String n) { name = n; }\n"
                "    public void enroll(Course c) { enrolledCourse = c; }\n"
                "    public void printSummary() {\n"
                "        System.out.println(\"Student: \" + name + \" is enrolled in \" +\n"
                "                           enrolledCourse.getName() + \" (\" + enrolledCourse.getCredits() + \" credits)\");\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Class Association & Composition (Beginner L3) ===\");\n"
                "        Course cs = new Course(\"Data Structures\", 4);\n"
                "        Student s = new Student(\"Alice\");\n"
                "        s.enroll(cs);\n"
                "        s.printSummary();\n"
                "    }\n"
                "}\n"
            )
            return "Class Composition", ["Component Course Class", "Composite Student Class", "Enrollment Association", "Aggregated State Report"], code
    elif category == "intermediate":
        if sub_lvl == "1":
            code = (
                "class Animal {\n"
                "    protected String name;\n"
                "    public Animal(String n) { name = n; }\n"
                "    public void makeSound() { System.out.println(name + \" makes a generic sound\"); }\n"
                "}\n\n"
                "class Dog extends Animal {\n"
                "    private String breed;\n"
                "    public Dog(String n, String b) { super(n); breed = b; }\n"
                "    @Override\n"
                "    public void makeSound() {\n"
                "        System.out.println(name + \" the \" + breed + \" barks enthusiastically!\");\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Single Inheritance & Method Overriding (Intermediate L1) ===\");\n"
                "        Animal generic = new Animal(\"Creature\");\n"
                "        Dog myDog = new Dog(\"Buddy\", \"Golden Retriever\");\n"
                "        generic.makeSound();\n"
                "        myDog.makeSound();\n"
                "    }\n"
                "}\n"
            )
            return "Inheritance & Method Overriding", ["Base Superclass Animal", "Subclass Dog with Extends", "Super Constructor Call", "Override Annotation Method"], code
        elif sub_lvl == "2":
            code = (
                "interface Drawable {\n"
                "    void draw();\n"
                "}\n\n"
                "abstract class Shape implements Drawable {\n"
                "    protected String color;\n"
                "    public Shape(String c) { color = c; }\n"
                "    public abstract double area();\n"
                "}\n\n"
                "class Circle extends Shape {\n"
                "    private double radius;\n"
                "    public Circle(String c, double r) { super(c); radius = r; }\n"
                "    public double area() { return Math.PI * radius * radius; }\n"
                "    public void draw() { System.out.printf(\"Drawing %s Circle of area %.2f\\n\", color, area()); }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Abstract Classes & Interface Contracts (Intermediate L2) ===\");\n"
                "        Circle c = new Circle(\"Red\", 5.0);\n"
                "        c.draw();\n"
                "    }\n"
                "}\n"
            )
            return "Abstract Class & Interface", ["Interface Declaration", "Abstract Shape Hierarchy", "Concrete Circle Subclass", "Area Implementation"], code
        else: # L3
            code = (
                "abstract class Employee {\n"
                "    private String name;\n"
                "    public Employee(String n) { name = n; }\n"
                "    public String getName() { return name; }\n"
                "    public abstract double calculateSalary();\n"
                "}\n\n"
                "class SalariedEmployee extends Employee {\n"
                "    private double monthlySalary;\n"
                "    public SalariedEmployee(String n, double s) { super(n); monthlySalary = s; }\n"
                "    public double calculateSalary() { return monthlySalary; }\n"
                "}\n\n"
                "class HourlyEmployee extends Employee {\n"
                "    private double rate; private int hours;\n"
                "    public HourlyEmployee(String n, double r, int h) { super(n); rate = r; hours = h; }\n"
                "    public double calculateSalary() { return rate * hours; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Dynamic Polymorphic Dispatch (Intermediate L3) ===\");\n"
                "        Employee[] staff = {\n"
                "            new SalariedEmployee(\"David\", 4500.0),\n"
                "            new HourlyEmployee(\"Emma\", 25.0, 160)\n"
                "        };\n"
                "        for (Employee e : staff) {\n"
                "            System.out.printf(\"Employee %s earned: $%.2f\\n\", e.getName(), e.calculateSalary());\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Polymorphic Employee Dispatch", ["Abstract Base Employee", "Derived Payment Classes", "Polymorphic Array Reference", "Dynamic Method Dispatch"], code
    else: # advanced
        if sub_lvl == "1":
            code = (
                "interface PaymentStrategy {\n"
                "    void pay(double amount);\n"
                "}\n\n"
                "class CreditCardPayment implements PaymentStrategy {\n"
                "    private String cardNumber;\n"
                "    public CreditCardPayment(String num) { cardNumber = num; }\n"
                "    public void pay(double amount) {\n"
                "        System.out.printf(\"Paid $%.2f via Credit Card [%s]\\n\", amount, cardNumber);\n"
                "    }\n"
                "}\n\n"
                "class PayPalPayment implements PaymentStrategy {\n"
                "    private String email;\n"
                "    public PayPalPayment(String em) { email = em; }\n"
                "    public void pay(double amount) {\n"
                "        System.out.printf(\"Paid $%.2f via PayPal [%s]\\n\", amount, email);\n"
                "    }\n"
                "}\n\n"
                "class ShoppingCart {\n"
                "    private PaymentStrategy strategy;\n"
                "    public void setPaymentStrategy(PaymentStrategy s) { strategy = s; }\n"
                "    public void checkout(double total) { strategy.pay(total); }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Strategy Design Pattern (Advanced L1) ===\");\n"
                "        ShoppingCart cart = new ShoppingCart();\n"
                "        cart.setPaymentStrategy(new CreditCardPayment(\"4111-XXXX-XXXX-9921\"));\n"
                "        cart.checkout(129.99);\n"
                "        cart.setPaymentStrategy(new PayPalPayment(\"user@example.com\"));\n"
                "        cart.checkout(45.50);\n"
                "    }\n"
                "}\n"
            )
            return "Strategy Design Pattern", ["Strategy Interface", "Concrete Payment Algorithms", "Context ShoppingCart", "Interchangeable Behavior"], code
        elif sub_lvl == "2":
            code = (
                "class DatabaseConnection {\n"
                "    private static volatile DatabaseConnection instance;\n"
                "    private String connectionUrl;\n"
                "    private DatabaseConnection() {\n"
                "        connectionUrl = \"jdbc:postgresql://localhost:5432/production_db\";\n"
                "    }\n"
                "    public static DatabaseConnection getInstance() {\n"
                "        if (instance == null) {\n"
                "            synchronized (DatabaseConnection.class) {\n"
                "                if (instance == null) instance = new DatabaseConnection();\n"
                "            }\n"
                "        }\n"
                "        return instance;\n"
                "    }\n"
                "    public void executeQuery(String sql) {\n"
                "        System.out.println(\"Executing query '\" + sql + \"' on \" + connectionUrl);\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Thread-Safe Singleton Pattern (Advanced L2) ===\");\n"
                "        DatabaseConnection db1 = DatabaseConnection.getInstance();\n"
                "        DatabaseConnection db2 = DatabaseConnection.getInstance();\n"
                "        db1.executeQuery(\"SELECT * FROM users;\");\n"
                "        System.out.println(\"Are both references identical? \" + (db1 == db2));\n"
                "    }\n"
                "}\n"
            )
            return "Thread-Safe Singleton Pattern", ["Private Constructor Guard", "Volatile Static Instance", "Double-Checked Locking", "Singleton Instance Equality"], code
        else: # L3
            code = (
                "import java.util.ArrayList;\n"
                "import java.util.List;\n\n"
                "class OrderItem {\n"
                "    private String sku;\n"
                "    private double unitPrice;\n"
                "    private int quantity;\n"
                "    public OrderItem(String s, double p, int q) { sku = s; unitPrice = p; quantity = q; }\n"
                "    public double getTotal() { return unitPrice * quantity; }\n"
                "    public String getSku() { return sku; }\n"
                "}\n\n"
                "class Order {\n"
                "    private String orderId;\n"
                "    private List<OrderItem> items = new ArrayList<>();\n"
                "    public Order(String id) { orderId = id; }\n"
                "    public void addItem(OrderItem item) { items.add(item); }\n"
                "    public double calculateSubtotal() {\n"
                "        double total = 0;\n"
                "        for (OrderItem it : items) total += it.getTotal();\n"
                "        return total;\n"
                "    }\n"
                "    public String getId() { return orderId; }\n"
                "}\n\n"
                "class OrderBillingService {\n"
                "    public static final double TAX_RATE = 0.08;\n"
                "    public void processInvoice(Order order) {\n"
                "        double subtotal = order.calculateSubtotal();\n"
                "        double tax = subtotal * TAX_RATE;\n"
                "        double finalAmount = subtotal + tax;\n"
                "        System.out.printf(\"Invoice for Order [%s]:\\n\", order.getId());\n"
                "        System.out.printf(\"  Subtotal: $%.2f | Tax: $%.2f | Final: $%.2f\\n\", subtotal, tax, finalAmount);\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Multi-Class Enterprise Order Processing (Advanced L3) ===\");\n"
                "        Order order = new Order(\"ORD-2026-X1\");\n"
                "        order.addItem(new OrderItem(\"Mechanical Keyboard\", 89.99, 1));\n"
                "        order.addItem(new OrderItem(\"Gaming Mouse\", 49.99, 2));\n"
                "        OrderBillingService billing = new OrderBillingService();\n"
                "        billing.processInvoice(order);\n"
                "    }\n"
                "}\n"
            )
            return "Enterprise Multi-Class Architecture", ["OrderItem Domain Entity", "Order Aggregate Root", "OrderBillingService Processor", "Tax & Subtotal Invoicing"], code


# =========================================================================
# 6. FILE HANDLING (9 GENUINELY DIFFERENT JAVA PROGRAMS)
# =========================================================================

def get_java_file_handling(category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    if category == "beginner":
        if sub_lvl == "1":
            code = (
                "import java.io.File;\n"
                "import java.io.FileWriter;\n"
                "import java.util.Scanner;\n"
                "import java.io.IOException;\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Basic File Write & Read (Beginner L1) ===\");\n"
                "        File sample = new File(\"notes.txt\");\n"
                "        try {\n"
                "            FileWriter writer = new FileWriter(sample);\n"
                "            writer.write(\"Java File Handling in KnowledgeStream AI\\n\");\n"
                "            writer.close();\n"
                "            Scanner reader = new Scanner(sample);\n"
                "            while (reader.hasNextLine()) System.out.println(\"Read: \" + reader.nextLine());\n"
                "            reader.close();\n"
                "        } catch (IOException e) {\n"
                "            System.err.println(\"File error: \" + e.getMessage());\n"
                "        } finally {\n"
                "            if (sample.exists()) sample.delete();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Basic File Write & Read", ["Create File Object", "Write via FileWriter", "Read via Scanner", "Cleanup Delete File"], code
        elif sub_lvl == "2":
            code = (
                "import java.io.File;\n"
                "import java.io.FileWriter;\n"
                "import java.io.IOException;\n"
                "import java.util.Date;\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Append Log Entries with Timestamps (Beginner L2) ===\");\n"
                "        File logFile = new File(\"app.log\");\n"
                "        try {\n"
                "            FileWriter logger = new FileWriter(logFile, true); // true = append mode\n"
                "            logger.write(\"[\" + new Date() + \"] INFO: Application started successfully.\\n\");\n"
                "            logger.write(\"[\" + new Date() + \"] INFO: User login verified.\\n\");\n"
                "            logger.close();\n"
                "            System.out.println(\"Log entries appended. Log size: \" + logFile.length() + \" bytes\");\n"
                "        } catch (IOException e) {\n"
                "            System.err.println(\"Log error: \" + e.getMessage());\n"
                "        } finally {\n"
                "            if (logFile.exists()) logFile.delete();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Append Log Records", ["Append Mode FileWriter", "Timestamp Formatting", "File Length Query", "File Clean Removal"], code
        else: # L3
            code = (
                "import java.io.File;\n"
                "import java.io.FileWriter;\n"
                "import java.util.Scanner;\n"
                "import java.io.IOException;\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== File Text Analytics: Words & Lines (Beginner L3) ===\");\n"
                "        File textFile = new File(\"article.txt\");\n"
                "        try {\n"
                "            FileWriter fw = new FileWriter(textFile);\n"
                "            fw.write(\"First line of content.\\nSecond line with more words.\\nThird line.\");\n"
                "            fw.close();\n"
                "            int lines = 0, words = 0, chars = 0;\n"
                "            Scanner sc = new Scanner(textFile);\n"
                "            while (sc.hasNextLine()) {\n"
                "                String l = sc.nextLine();\n"
                "                lines++;\n"
                "                chars += l.length();\n"
                "                words += l.split(\"\\\\s+\").length;\n"
                "            }\n"
                "            sc.close();\n"
                "            System.out.println(\"Lines: \" + lines + \" | Words: \" + words + \" | Chars: \" + chars);\n"
                "        } catch (IOException e) {\n"
                "            System.err.println(\"Analytics error: \" + e.getMessage());\n"
                "        } finally {\n"
                "            if (textFile.exists()) textFile.delete();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "File Text Analytics", ["Create Multi-Line File", "Count Total Lines", "Count Words via Regex", "Character Count Sum"], code
    elif category == "intermediate":
        if sub_lvl == "1":
            code = (
                "import java.io.File;\n"
                "import java.io.BufferedReader;\n"
                "import java.io.BufferedWriter;\n"
                "import java.io.FileReader;\n"
                "import java.io.FileWriter;\n"
                "import java.io.IOException;\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Try-With-Resources Buffered Streams (Intermediate L1) ===\");\n"
                "        File file = new File(\"buffered.txt\");\n"
                "        try (BufferedWriter bw = new BufferedWriter(new FileWriter(file))) {\n"
                "            bw.write(\"Buffered output line 1\");\n"
                "            bw.newLine();\n"
                "            bw.write(\"Buffered output line 2\");\n"
                "        } catch (IOException e) {\n"
                "            System.err.println(\"Write error: \" + e.getMessage());\n"
                "        }\n"
                "        try (BufferedReader br = new BufferedReader(new FileReader(file))) {\n"
                "            String line;\n"
                "            while ((line = br.readLine()) != null) {\n"
                "                System.out.println(\"Buffered read: \" + line);\n"
                "            }\n"
                "        } catch (IOException e) {\n"
                "            System.err.println(\"Read error: \" + e.getMessage());\n"
                "        } finally {\n"
                "            if (file.exists()) file.delete();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Buffered Streams Try-With-Resources", ["BufferedWriter Resource", "NewLine Stream Insertion", "BufferedReader Reading", "AutoCloseable Stream Management"], code
        elif sub_lvl == "2":
            code = (
                "import java.io.File;\n"
                "import java.io.FileWriter;\n"
                "import java.io.BufferedReader;\n"
                "import java.io.FileReader;\n"
                "import java.io.IOException;\n"
                "import java.util.ArrayList;\n"
                "import java.util.List;\n\n"
                "class EmployeeRecord {\n"
                "    int id; String name; double salary;\n"
                "    public EmployeeRecord(int i, String n, double s) { id = i; name = n; salary = s; }\n"
                "    public String toString() { return \"ID: \" + id + \" | \" + name + \" ($ \" + salary + \")\"; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== CSV File Parser into Objects (Intermediate L2) ===\");\n"
                "        File csv = new File(\"employees.csv\");\n"
                "        try {\n"
                "            FileWriter fw = new FileWriter(csv);\n"
                "            fw.write(\"101,John Doe,65000\\n102,Jane Smith,72000\\n103,Bob Lee,58000\\n\");\n"
                "            fw.close();\n"
                "            List<EmployeeRecord> records = new ArrayList<>();\n"
                "            try (BufferedReader br = new BufferedReader(new FileReader(csv))) {\n"
                "                String row;\n"
                "                while ((row = br.readLine()) != null) {\n"
                "                    String[] tokens = row.split(\",\");\n"
                "                    records.add(new EmployeeRecord(Integer.parseInt(tokens[0]), tokens[1], Double.parseDouble(tokens[2])));\n"
                "                }\n"
                "            }\n"
                "            records.forEach(System.out::println);\n"
                "        } catch (IOException e) {\n"
                "            System.err.println(\"CSV error: \" + e.getMessage());\n"
                "        } finally {\n"
                "            if (csv.exists()) csv.delete();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "CSV File Parsing to Objects", ["Write Delimited CSV", "Split Comma Tokens", "Map into Record Objects", "List Display"], code
        else: # L3
            code = (
                "import java.io.File;\n"
                "import java.io.FileInputStream;\n"
                "import java.io.FileOutputStream;\n"
                "import java.io.IOException;\n\n"
                "public class Main {\n"
                "    public static void copyBinary(File src, File dest) throws IOException {\n"
                "        try (FileInputStream in = new FileInputStream(src);\n"
                "             FileOutputStream out = new FileOutputStream(dest)) {\n"
                "            byte[] buffer = new byte[1024];\n"
                "            int bytesRead;\n"
                "            while ((bytesRead = in.read(buffer)) != -1) {\n"
                "                out.write(buffer, 0, bytesRead);\n"
                "            }\n"
                "        }\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Byte Stream File Copy Utility (Intermediate L3) ===\");\n"
                "        File src = new File(\"source.bin\");\n"
                "        File dest = new File(\"destination.bin\");\n"
                "        try {\n"
                "            FileOutputStream fos = new FileOutputStream(src);\n"
                "            fos.write(new byte[]{0x4A, 0x41, 0x56, 0x41}); // 'JAVA'\n"
                "            fos.close();\n"
                "            copyBinary(src, dest);\n"
                "            System.out.println(\"Binary file copied. Destination size: \" + dest.length() + \" bytes\");\n"
                "        } catch (IOException e) {\n"
                "            System.err.println(\"Copy error: \" + e.getMessage());\n"
                "        } finally {\n"
                "            if (src.exists()) src.delete();\n"
                "            if (dest.exists()) dest.delete();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Byte Stream File Copy", ["FileInputStream Buffer", "FileOutputStream Destination", "Chunked Byte Transfer", "Verification"], code
    else: # advanced
        if sub_lvl == "1":
            code = (
                "import java.io.File;\n\n"
                "public class Main {\n"
                "    public static int scanDirectory(File dir, String extension) {\n"
                "        int count = 0;\n"
                "        File[] files = dir.listFiles();\n"
                "        if (files == null) return 0;\n"
                "        for (File f : files) {\n"
                "            if (f.isDirectory()) {\n"
                "                count += scanDirectory(f, extension);\n"
                "            } else if (f.getName().endsWith(extension)) {\n"
                "                System.out.println(\"Found: \" + f.getName() + \" (\" + f.length() + \" bytes)\");\n"
                "                count++;\n"
                "            }\n"
                "        }\n"
                "        return count;\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Recursive Directory Scanner (Advanced L1) ===\");\n"
                "        File currentDir = new File(\".\");\n"
                "        int matched = scanDirectory(currentDir, \".java\");\n"
                "        System.out.println(\"Total matching files found: \" + matched);\n"
                "    }\n"
                "}\n"
            )
            return "Recursive Directory Scanner", ["File.listFiles Protocol", "Recursive Subdirectory Call", "Extension Pattern Matching", "Aggregate Count"], code
        elif sub_lvl == "2":
            code = (
                "import java.io.File;\n"
                "import java.io.Serializable;\n"
                "import java.io.ObjectOutputStream;\n"
                "import java.io.ObjectInputStream;\n"
                "import java.io.FileOutputStream;\n"
                "import java.io.FileInputStream;\n"
                "import java.io.IOException;\n\n"
                "class UserSession implements Serializable {\n"
                "    private static final long serialVersionUID = 1L;\n"
                "    String username; int permissions;\n"
                "    public UserSession(String u, int p) { username = u; permissions = p; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Object Serialization & Deserialization (Advanced L2) ===\");\n"
                "        File serFile = new File(\"session.ser\");\n"
                "        try {\n"
                "            try (ObjectOutputStream oos = new ObjectOutputStream(new FileOutputStream(serFile))) {\n"
                "                oos.writeObject(new UserSession(\"admin_user\", 777));\n"
                "            }\n"
                "            try (ObjectInputStream ois = new ObjectInputStream(new FileInputStream(serFile))) {\n"
                "                UserSession s = (UserSession) ois.readObject();\n"
                "                System.out.println(\"Deserialized: user=\" + s.username + \", perm=\" + s.permissions);\n"
                "            }\n"
                "        } catch (Exception e) {\n"
                "            System.err.println(\"Serialization error: \" + e.getMessage());\n"
                "        } finally {\n"
                "            if (serFile.exists()) serFile.delete();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Object Serialization", ["Serializable Interface", "ObjectOutputStream Write", "ObjectInputStream Read", "Type-Cast Restoration"], code
        else: # L3
            code = (
                "import java.io.File;\n"
                "import java.io.FileWriter;\n"
                "import java.io.IOException;\n\n"
                "class AtomicFileWriter {\n"
                "    public static void atomicWrite(File target, String content) throws IOException {\n"
                "        File temp = new File(target.getAbsolutePath() + \".tmp\");\n"
                "        try (FileWriter fw = new FileWriter(temp)) {\n"
                "            fw.write(content);\n"
                "            fw.flush();\n"
                "        }\n"
                "        if (target.exists() && !target.delete()) {\n"
                "            throw new IOException(\"Failed to delete existing target file\");\n"
                "        }\n"
                "        if (!temp.renameTo(target)) {\n"
                "            throw new IOException(\"Failed to atomically rename temp file to target\");\n"
                "        }\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Atomic File Writer with Temp Staging (Advanced L3) ===\");\n"
                "        File target = new File(\"critical_config.json\");\n"
                "        try {\n"
                "            AtomicFileWriter.atomicWrite(target, \"{\\\"status\\\": \\\"HEALTHY\\\", \\\"version\\\": 2}\");\n"
                "            System.out.println(\"Target exists: \" + target.exists() + \" (Size: \" + target.length() + \" bytes)\");\n"
                "        } catch (IOException e) {\n"
                "            System.err.println(\"Atomic write error: \" + e.getMessage());\n"
                "        } finally {\n"
                "            if (target.exists()) target.delete();\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Atomic File Update Architecture", ["Staging Temp File", "Flush Stream Content", "Atomic Rename Switch", "Corruption Prevention"], code


# =========================================================================
# 7. MULTITHREADING (9 GENUINELY DIFFERENT JAVA PROGRAMS)
# =========================================================================

def get_java_multithreading(category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    if category == "beginner":
        if sub_lvl == "1":
            code = (
                "class WorkerThread extends Thread {\n"
                "    private String name;\n"
                "    public WorkerThread(String n) { name = n; }\n"
                "    @Override\n"
                "    public void run() {\n"
                "        System.out.println(\"Thread \" + name + \" is running\");\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Extending Thread Class (Beginner L1) ===\");\n"
                "        WorkerThread t1 = new WorkerThread(\"A\");\n"
                "        WorkerThread t2 = new WorkerThread(\"B\");\n"
                "        t1.start();\n"
                "        t2.start();\n"
                "    }\n"
                "}\n"
            )
            return "Extending Thread Class", ["Subclass Thread", "Override Run Method", "Call Start()", "Concurrent Output"], code
        elif sub_lvl == "2":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Implementing Runnable with Lambda (Beginner L2) ===\");\n"
                "        Runnable task1 = () -> System.out.println(\"Runnable lambda task 1 executed\");\n"
                "        Runnable task2 = () -> System.out.println(\"Runnable lambda task 2 executed\");\n"
                "        Thread t1 = new Thread(task1);\n"
                "        Thread t2 = new Thread(task2);\n"
                "        t1.start(); t2.start();\n"
                "    }\n"
                "}\n"
            )
            return "Runnable Lambda Execution", ["Runnable Interface", "Lambda Body", "Thread Constructor", "Start Concurrency"], code
        else: # L3
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) throws InterruptedException {\n"
                "        System.out.println(\"=== Thread Sleep & Join Coordination (Beginner L3) ===\");\n"
                "        Thread worker = new Thread(() -> {\n"
                "            try {\n"
                "                System.out.println(\"Worker starting work...\");\n"
                "                Thread.sleep(100);\n"
                "                System.out.println(\"Worker completed work.\");\n"
                "            } catch (InterruptedException e) {}\n"
                "        });\n"
                "        worker.start();\n"
                "        System.out.println(\"Main thread waiting for worker via join()...\");\n"
                "        worker.join();\n"
                "        System.out.println(\"Main thread resumes after worker finish.\");\n"
                "    }\n"
                "}\n"
            )
            return "Sleep & Join Coordination", ["Start Worker Thread", "Thread.sleep Delay", "Thread.join Synchronization", "Deterministic Sequence"], code
    elif category == "intermediate":
        if sub_lvl == "1":
            code = (
                "class Counter {\n"
                "    private int count = 0;\n"
                "    public synchronized void increment() { count++; }\n"
                "    public int getCount() { return count; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) throws InterruptedException {\n"
                "        System.out.println(\"=== Synchronized Method Thread Safety (Intermediate L1) ===\");\n"
                "        Counter counter = new Counter();\n"
                "        Thread t1 = new Thread(() -> { for (int i = 0; i < 500; i++) counter.increment(); });\n"
                "        Thread t2 = new Thread(() -> { for (int i = 0; i < 500; i++) counter.increment(); });\n"
                "        t1.start(); t2.start();\n"
                "        t1.join(); t2.join();\n"
                "        System.out.println(\"Final count (expected 1000): \" + counter.getCount());\n"
                "    }\n"
                "}\n"
            )
            return "Synchronized Method Safety", ["Shared Counter State", "Synchronized Mutex Lock", "Concurrent Contention", "Race-Free Result"], code
        elif sub_lvl == "2":
            code = (
                "import java.util.concurrent.atomic.AtomicInteger;\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) throws InterruptedException {\n"
                "        System.out.println(\"=== Lock-Free AtomicInteger Concurrency (Intermediate L2) ===\");\n"
                "        AtomicInteger atomicCount = new AtomicInteger(0);\n"
                "        Thread t1 = new Thread(() -> { for (int i = 0; i < 1000; i++) atomicCount.incrementAndGet(); });\n"
                "        Thread t2 = new Thread(() -> { for (int i = 0; i < 1000; i++) atomicCount.incrementAndGet(); });\n"
                "        t1.start(); t2.start();\n"
                "        t1.join(); t2.join();\n"
                "        System.out.println(\"Atomic count result (expected 2000): \" + atomicCount.get());\n"
                "    }\n"
                "}\n"
            )
            return "AtomicInteger Lock-Free Concurrency", ["AtomicInteger Import", "incrementAndGet CAS Operation", "Parallel Updates", "Safe Value Retrieval"], code
        else: # L3
            code = (
                "import java.util.LinkedList;\n"
                "import java.util.Queue;\n\n"
                "class BoundedBuffer {\n"
                "    private Queue<Integer> queue = new LinkedList<>();\n"
                "    private int capacity = 2;\n"
                "    public synchronized void produce(int val) throws InterruptedException {\n"
                "        while (queue.size() == capacity) wait();\n"
                "        queue.add(val);\n"
                "        System.out.println(\"Produced: \" + val);\n"
                "        notifyAll();\n"
                "    }\n"
                "    public synchronized int consume() throws InterruptedException {\n"
                "        while (queue.isEmpty()) wait();\n"
                "        int val = queue.poll();\n"
                "        System.out.println(\"Consumed: \" + val);\n"
                "        notifyAll();\n"
                "        return val;\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) throws InterruptedException {\n"
                "        System.out.println(\"=== Producer-Consumer with Wait & Notify (Intermediate L3) ===\");\n"
                "        BoundedBuffer buffer = new BoundedBuffer();\n"
                "        Thread p = new Thread(() -> {\n"
                "            try { buffer.produce(10); buffer.produce(20); } catch (Exception e) {}\n"
                "        });\n"
                "        Thread c = new Thread(() -> {\n"
                "            try { buffer.consume(); buffer.consume(); } catch (Exception e) {}\n"
                "        });\n"
                "        p.start(); c.start();\n"
                "        p.join(); c.join();\n"
                "    }\n"
                "}\n"
            )
            return "Producer-Consumer with Wait/Notify", ["Bounded Buffer Queue", "Wait on Full/Empty", "NotifyAll Wakeup", "Thread Coordination"], code
    else: # advanced
        if sub_lvl == "1":
            code = (
                "import java.util.concurrent.locks.ReentrantLock;\n"
                "import java.util.concurrent.locks.Condition;\n\n"
                "class LockBuffer {\n"
                "    private ReentrantLock lock = new ReentrantLock();\n"
                "    private Condition notFull = lock.newCondition();\n"
                "    private Condition notEmpty = lock.newCondition();\n"
                "    private int value = -1;\n"
                "    public void write(int v) {\n"
                "        lock.lock();\n"
                "        try {\n"
                "            value = v;\n"
                "            System.out.println(\"LockBuffer write: \" + v);\n"
                "            notEmpty.signal();\n"
                "        } finally { lock.unlock(); }\n"
                "    }\n"
                "    public int read() throws InterruptedException {\n"
                "        lock.lock();\n"
                "        try {\n"
                "            while (value == -1) notEmpty.await();\n"
                "            int r = value; value = -1;\n"
                "            System.out.println(\"LockBuffer read: \" + r);\n"
                "            return r;\n"
                "        } finally { lock.unlock(); }\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) throws InterruptedException {\n"
                "        System.out.println(\"=== ReentrantLock & Condition Variables (Advanced L1) ===\");\n"
                "        LockBuffer buf = new LockBuffer();\n"
                "        Thread writer = new Thread(() -> buf.write(42));\n"
                "        Thread reader = new Thread(() -> { try { buf.read(); } catch (Exception e) {} });\n"
                "        reader.start(); Thread.sleep(50); writer.start();\n"
                "        reader.join(); writer.join();\n"
                "    }\n"
                "}\n"
            )
            return "ReentrantLock & Condition Signaling", ["ReentrantLock Instance", "Condition await & signal", "Explicit Unlock in Finally", "Thread Safe Handoff"], code
        elif sub_lvl == "2":
            code = (
                "import java.util.concurrent.ExecutorService;\n"
                "import java.util.concurrent.Executors;\n"
                "import java.util.concurrent.Future;\n"
                "import java.util.concurrent.Callable;\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) throws Exception {\n"
                "        System.out.println(\"=== Thread Pool Executor with Future (Advanced L2) ===\");\n"
                "        ExecutorService executor = Executors.newFixedThreadPool(2);\n"
                "        Callable<Integer> computeTask = () -> {\n"
                "            int total = 0;\n"
                "            for (int i = 1; i <= 100; i++) total += i;\n"
                "            return total;\n"
                "        };\n"
                "        Future<Integer> futureResult = executor.submit(computeTask);\n"
                "        System.out.println(\"Task submitted, waiting for completion...\");\n"
                "        int result = futureResult.get();\n"
                "        System.out.println(\"Asynchronous computation result: \" + result);\n"
                "        executor.shutdown();\n"
                "    }\n"
                "}\n"
            )
            return "ExecutorService & Futures", ["Fixed Thread Pool Setup", "Callable Interface Task", "Future.get Blocking Retrieval", "Executor Shutdown Protocol"], code
        else: # L3
            code = (
                "import java.util.concurrent.ForkJoinPool;\n"
                "import java.util.concurrent.RecursiveTask;\n\n"
                "class ParallelSumTask extends RecursiveTask<Long> {\n"
                "    private int[] data;\n"
                "    private int start, end;\n"
                "    private static final int THRESHOLD = 500;\n"
                "    public ParallelSumTask(int[] d, int s, int e) { data = d; start = s; end = e; }\n"
                "    @Override\n"
                "    protected Long compute() {\n"
                "        if (end - start <= THRESHOLD) {\n"
                "            long sum = 0;\n"
                "            for (int i = start; i < end; i++) sum += data[i];\n"
                "            return sum;\n"
                "        }\n"
                "        int mid = start + (end - start) / 2;\n"
                "        ParallelSumTask left = new ParallelSumTask(data, start, mid);\n"
                "        ParallelSumTask right = new ParallelSumTask(data, mid, end);\n"
                "        left.fork();\n"
                "        return right.compute() + left.join();\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== ForkJoinPool Parallel Divide-and-Conquer (Advanced L3) ===\");\n"
                "        int[] arr = new int[2000];\n"
                "        for (int i = 0; i < arr.length; i++) arr[i] = 1;\n"
                "        ForkJoinPool pool = new ForkJoinPool();\n"
                "        long total = pool.invoke(new ParallelSumTask(arr, 0, arr.length));\n"
                "        System.out.println(\"ForkJoin parallel sum (expected 2000): \" + total);\n"
                "        pool.shutdown();\n"
                "    }\n"
                "}\n"
            )
            return "ForkJoinPool Parallel Processing", ["RecursiveTask Base Class", "Threshold Divide & Conquer", "Fork & Join Subtasks", "ForkJoinPool Invocation"], code


# =========================================================================
# 8. EXCEPTION HANDLING (9 GENUINELY DIFFERENT JAVA PROGRAMS)
# =========================================================================

def get_java_exception_handling(category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    if category == "beginner":
        if sub_lvl == "1":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Basic Try-Catch Arithmetic Exception (Beginner L1) ===\");\n"
                "        try {\n"
                "            int numerator = 50;\n"
                "            int denominator = 0;\n"
                "            int quotient = numerator / denominator;\n"
                "            System.out.println(\"Result: \" + quotient);\n"
                "        } catch (ArithmeticException e) {\n"
                "            System.out.println(\"Caught division error: \" + e.getMessage());\n"
                "        }\n"
                "        System.out.println(\"Program continues normally after catch.\");\n"
                "    }\n"
                "}\n"
            )
            return "Basic Try-Catch", ["Try Block Calculation", "Catch ArithmeticException", "Graceful Degradation", "Continued Flow"], code
        elif sub_lvl == "2":
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Multi-Catch Exception Handler (Beginner L2) ===\");\n"
                "        String[] inputs = {\"123\", \"invalid_num\"};\n"
                "        int[] values = {10, 20};\n"
                "        try {\n"
                "            int parsed = Integer.parseInt(inputs[1]);\n"
                "            int outOfBounds = values[5];\n"
                "        } catch (NumberFormatException e) {\n"
                "            System.out.println(\"Caught parsing error: \" + e.getMessage());\n"
                "        } catch (ArrayIndexOutOfBoundsException e) {\n"
                "            System.out.println(\"Caught array index error: \" + e.getMessage());\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Multi-Catch Handler", ["Parsing String to Int", "Multi-Catch NumberFormat", "Multi-Catch IndexOutOfBounds", "Safe Diagnostic Print"], code
        else: # L3
            code = (
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Try-Catch-Finally Execution Guarantee (Beginner L3) ===\");\n"
                "        boolean resourceCleaned = false;\n"
                "        try {\n"
                "            System.out.println(\"Opening volatile resource...\");\n"
                "            int val = 100 / 0;\n"
                "        } catch (ArithmeticException e) {\n"
                "            System.out.println(\"Exception handled in catch block.\");\n"
                "        } finally {\n"
                "            resourceCleaned = true;\n"
                "            System.out.println(\"Finally block executed: Resource cleaned successfully.\");\n"
                "        }\n"
                "        System.out.println(\"Resource cleaned state: \" + resourceCleaned);\n"
                "    }\n"
                "}\n"
            )
            return "Try-Catch-Finally Guarantee", ["Volatile Resource Simulation", "Catch Interception", "Finally Cleanup Execution", "State Verification"], code
    elif category == "intermediate":
        if sub_lvl == "1":
            code = (
                "public class Main {\n"
                "    public static void validateAge(int age) {\n"
                "        if (age < 0 || age > 130) {\n"
                "            throw new IllegalArgumentException(\"Age must be between 0 and 130. Given: \" + age);\n"
                "        }\n"
                "        System.out.println(\"Age is valid: \" + age);\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Throwing Explicit IllegalArgumentException (Intermediate L1) ===\");\n"
                "        try {\n"
                "            validateAge(25);\n"
                "            validateAge(-5); // Triggers exception\n"
                "        } catch (IllegalArgumentException e) {\n"
                "            System.out.println(\"Validation failed: \" + e.getMessage());\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Throwing IllegalArgumentException", ["Input Boundary Guard", "Explicit Throw Keyword", "Catch Handling", "Error Message Verification"], code
        elif sub_lvl == "2":
            code = (
                "class InsufficientFundsException extends Exception {\n"
                "    private double deficit;\n"
                "    public InsufficientFundsException(double d) {\n"
                "        super(\"Shortfall of $\" + d);\n"
                "        deficit = d;\n"
                "    }\n"
                "    public double getDeficit() { return deficit; }\n"
                "}\n\n"
                "class Account {\n"
                "    private double balance = 100.0;\n"
                "    public void withdraw(double amount) throws InsufficientFundsException {\n"
                "        if (amount > balance) throw new InsufficientFundsException(amount - balance);\n"
                "        balance -= amount;\n"
                "    }\n"
                "    public double getBalance() { return balance; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Custom Checked Exception (Intermediate L2) ===\");\n"
                "        Account acc = new Account();\n"
                "        try {\n"
                "            acc.withdraw(150.0);\n"
                "        } catch (InsufficientFundsException e) {\n"
                "            System.out.println(\"Transaction declined: \" + e.getMessage() + \" (Deficit: $\" + e.getDeficit() + \")\");\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Custom Checked Exception", ["Custom Exception Subclass", "Deficit Field and Getter", "Throws Declaration", "Catch Custom Instance"], code
        else: # L3
            code = (
                "class EntityNotFoundException extends RuntimeException {\n"
                "    private String entityId;\n"
                "    public EntityNotFoundException(String id) {\n"
                "        super(\"Entity not found in database: \" + id);\n"
                "        entityId = id;\n"
                "    }\n"
                "    public String getEntityId() { return entityId; }\n"
                "}\n\n"
                "class UserRepository {\n"
                "    public String findUser(String id) {\n"
                "        if (!id.equals(\"usr_admin\")) throw new EntityNotFoundException(id);\n"
                "        return \"Admin Profile\";\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Custom Unchecked RuntimeException (Intermediate L3) ===\");\n"
                "        UserRepository repo = new UserRepository();\n"
                "        try {\n"
                "            System.out.println(\"Found: \" + repo.findUser(\"usr_guest\"));\n"
                "        } catch (EntityNotFoundException e) {\n"
                "            System.out.println(\"Repository error: \" + e.getMessage() + \" (Key: \" + e.getEntityId() + \")\");\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Custom Unchecked RuntimeException", ["RuntimeException Inheritance", "Unchecked Flow", "Repository Entity Lookup", "Error Interception"], code
    else: # advanced
        if sub_lvl == "1":
            code = (
                "class DatabaseSession implements AutoCloseable {\n"
                "    public void query(String sql) {\n"
                "        System.out.println(\"Executing transactional query: \" + sql);\n"
                "    }\n"
                "    @Override\n"
                "    public void close() {\n"
                "        System.out.println(\"DatabaseSession connection safely closed via AutoCloseable.\");\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Try-With-Resources AutoCloseable (Advanced L1) ===\");\n"
                "        try (DatabaseSession session = new DatabaseSession()) {\n"
                "            session.query(\"UPDATE accounts SET balance = balance - 100 WHERE id = 1\");\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Try-With-Resources AutoCloseable", ["AutoCloseable Interface", "Override Close Method", "Try-With-Resources Scoping", "Guaranteed Tear-Down"], code
        elif sub_lvl == "2":
            code = (
                "import java.io.IOException;\n\n"
                "class ServiceException extends Exception {\n"
                "    public ServiceException(String msg, Throwable cause) { super(msg, cause); }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void loadConfig() throws ServiceException {\n"
                "        try {\n"
                "            throw new IOException(\"Socket connection timed out during file read\");\n"
                "        } catch (IOException lowLevelEx) {\n"
                "            throw new ServiceException(\"ConfigService failed to load cluster configuration\", lowLevelEx);\n"
                "        }\n"
                "    }\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Exception Chaining & Root Cause Analysis (Advanced L2) ===\");\n"
                "        try {\n"
                "            loadConfig();\n"
                "        } catch (ServiceException e) {\n"
                "            System.out.println(\"Service Layer caught: \" + e.getMessage());\n"
                "            System.out.println(\"Root Cause detected: \" + e.getCause().getMessage());\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Exception Chaining & Cause Extraction", ["Chained ServiceException", "Wrap Low-Level IOException", "Extract getCause()", "Multi-Tier Layer Reporting"], code
        else: # L3
            code = (
                "enum ErrorCode {\n"
                "    INVALID_PAYLOAD, TIMEOUT, UNAUTHORIZED\n"
                "}\n\n"
                "class GatewayException extends Exception {\n"
                "    private ErrorCode code;\n"
                "    public GatewayException(ErrorCode c, String msg) { super(msg); code = c; }\n"
                "    public ErrorCode getCode() { return code; }\n"
                "}\n\n"
                "class ExceptionDispatcher {\n"
                "    public static void handle(GatewayException e) {\n"
                "        System.out.println(\"[Audit Log] Category: \" + e.getCode() + \" | Error: \" + e.getMessage());\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Enterprise Error Dispatch Pipeline (Advanced L3) ===\");\n"
                "        try {\n"
                "            throw new GatewayException(ErrorCode.UNAUTHORIZED, \"Token signature verification expired.\");\n"
                "        } catch (GatewayException e) {\n"
                "            ExceptionDispatcher.handle(e);\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return "Enterprise Error Dispatch Pipeline", ["ErrorCode Enum", "GatewayException with Enum", "Centralized ExceptionDispatcher", "Audit Logging Resolution"], code


# =========================================================================
# DYNAMIC JAVA SYNTHESIZER FOR ANY TOPIC (ZERO ARITHMETIC GUARANTEE)
# Generates 9 genuinely distinct programs for ANY custom Java topic.
# =========================================================================

def synthesize_java_dynamic_program(project: str, category: str, sub_lvl: str) -> Tuple[str, List[str], str]:
    clean_topic = re.sub(r"[^a-zA-Z0-9 ]", "", project).strip() or "Application"
    words = clean_topic.split()
    entity_name = "".join(w.capitalize() for w in words) or "DomainComponent"

    def fill(template: str) -> str:
        return template.replace("%%ENTITY%%", entity_name).replace("%%TOPIC%%", clean_topic)

    if category == "beginner":
        if sub_lvl == "1":
            raw = (
                "class %%ENTITY%%Model {\n"
                "    private String name;\n"
                "    private int id;\n"
                "    public %%ENTITY%%Model(String n, int i) { name = n; id = i; }\n"
                "    public String getName() { return name; }\n"
                "    public int getId() { return id; }\n"
                "    public void display() {\n"
                "        System.out.println(\"[%%TOPIC%%] Entity: \" + name + \" (ID: \" + id + \")\");\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== %%TOPIC%% Fundamentals (Beginner L1) ===\");\n"
                "        %%ENTITY%%Model item = new %%ENTITY%%Model(\"Primary %%TOPIC%%\", 101);\n"
                "        item.display();\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} Direct Model", ["Model Definition", "Constructor Setup", "Display Method", "Instance Driver"], fill(raw)
        elif sub_lvl == "2":
            raw = (
                "class %%ENTITY%%Validator {\n"
                "    public static boolean isValidState(String status) {\n"
                "        return status != null && !status.trim().isEmpty() && !status.equalsIgnoreCase(\"ERROR\");\n"
                "    }\n"
                "    public static void inspect(String context, String status) {\n"
                "        boolean ok = isValidState(status);\n"
                "        System.out.println(\"[%%TOPIC%%] Context: '\" + context + \"' status valid? \" + ok);\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== %%TOPIC%% State Validation (Beginner L2) ===\");\n"
                "        %%ENTITY%%Validator.inspect(\"Operation Alpha\", \"ACTIVE\");\n"
                "        %%ENTITY%%Validator.inspect(\"Operation Beta\", \"ERROR\");\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} State Validation", ["Validator Utility", "State Check Predicate", "Inspection Reporter", "Test Drivers"], fill(raw)
        else: # L3
            raw = (
                "class %%ENTITY%%Task {\n"
                "    private String taskTitle;\n"
                "    private boolean completed;\n"
                "    public %%ENTITY%%Task(String t) { taskTitle = t; completed = false; }\n"
                "    public void complete() { completed = true; }\n"
                "    public String getStatus() { return taskTitle + \" -> \" + (completed ? \"DONE\" : \"PENDING\"); }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== %%TOPIC%% Practical Task Flow (Beginner L3) ===\");\n"
                "        %%ENTITY%%Task t1 = new %%ENTITY%%Task(\"Init %%TOPIC%% subsystem\");\n"
                "        %%ENTITY%%Task t2 = new %%ENTITY%%Task(\"Verify telemetry channel\");\n"
                "        t1.complete();\n"
                "        System.out.println(t1.getStatus());\n"
                "        System.out.println(t2.getStatus());\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} Task Flow", ["Task Model", "State Mutation", "Status Query", "Verification"], fill(raw)
    elif category == "intermediate":
        if sub_lvl == "1":
            raw = (
                "class %%ENTITY%%Manager {\n"
                "    private String domainScope;\n"
                "    private int activeCount;\n"
                "    public %%ENTITY%%Manager(String scope) { domainScope = scope; activeCount = 0; }\n"
                "    public void registerProcess(String procName) {\n"
                "        activeCount++;\n"
                "        System.out.println(\"Registered \" + procName + \" under [\" + domainScope + \"]. Total: \" + activeCount);\n"
                "    }\n"
                "    public void terminateProcess(String procName) {\n"
                "        if (activeCount > 0) activeCount--;\n"
                "        System.out.println(\"Terminated \" + procName + \". Remaining: \" + activeCount);\n"
                "    }\n"
                "    public int getActiveCount() { return activeCount; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== %%TOPIC%% Process Manager (Intermediate L1) ===\");\n"
                "        %%ENTITY%%Manager mgr = new %%ENTITY%%Manager(\"Production Scope\");\n"
                "        mgr.registerProcess(\"Service-A\");\n"
                "        mgr.registerProcess(\"Service-B\");\n"
                "        mgr.terminateProcess(\"Service-A\");\n"
                "        System.out.println(\"Active count: \" + mgr.getActiveCount());\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} Process Manager", ["Manager Class", "Process Registration", "Resource Deallocation", "State Metrics"], fill(raw)
        elif sub_lvl == "2":
            raw = (
                "class %%ENTITY%%Pipeline {\n"
                "    public static String sanitizeInput(String raw) {\n"
                "        if (raw == null) throw new IllegalArgumentException(\"Input cannot be null\");\n"
                "        return raw.trim().toUpperCase();\n"
                "    }\n"
                "    public static String transform(String token) {\n"
                "        String clean = sanitizeInput(token);\n"
                "        return \"PROCESSED-\" + clean + \"-CHECKSUM#\" + Math.abs(clean.hashCode() % 1000);\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== %%TOPIC%% Transformation Pipeline (Intermediate L2) ===\");\n"
                "        String[] inputs = {\"payload_alpha\", \" telemetry_beta \", \"event_gamma\"};\n"
                "        for (String input : inputs) {\n"
                "            String result = %%ENTITY%%Pipeline.transform(input);\n"
                "            System.out.println(\"Transformed: \" + result);\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} Transformation Pipeline", ["Input Sanitization", "Checksum Computation", "Pipeline Step", "Batch Verification"], fill(raw)
        else: # L3
            raw = (
                "import java.util.ArrayList;\n"
                "import java.util.List;\n\n"
                "class %%ENTITY%%Record {\n"
                "    String key; int priority;\n"
                "    public %%ENTITY%%Record(String k, int p) { key = k; priority = p; }\n"
                "    public String toString() { return \"Record[\" + key + \", Priority: \" + priority + \"]\"; }\n"
                "}\n\n"
                "class %%ENTITY%%Registry {\n"
                "    private List<%%ENTITY%%Record> list = new ArrayList<>();\n"
                "    public void record(%%ENTITY%%Record r) { list.add(r); }\n"
                "    public List<%%ENTITY%%Record> getHighPriority(int threshold) {\n"
                "        List<%%ENTITY%%Record> high = new ArrayList<>();\n"
                "        for (%%ENTITY%%Record r : list) if (r.priority >= threshold) high.add(r);\n"
                "        return high;\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== %%TOPIC%% Collection Registry (Intermediate L3) ===\");\n"
                "        %%ENTITY%%Registry registry = new %%ENTITY%%Registry();\n"
                "        registry.record(new %%ENTITY%%Record(\"Audit\", 5));\n"
                "        registry.record(new %%ENTITY%%Record(\"Routine\", 2));\n"
                "        registry.record(new %%ENTITY%%Record(\"Security\", 8));\n"
                "        List<%%ENTITY%%Record> filtered = registry.getHighPriority(5);\n"
                "        System.out.println(\"High priority items count: \" + filtered.size());\n"
                "        filtered.forEach(System.out::println);\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} Collection Registry", ["Domain Record Class", "Registry Collection", "Filter Criteria Loop", "Formatted Result"], fill(raw)
    else: # advanced
        if sub_lvl == "1":
            raw = (
                "interface %%ENTITY%%Provider<T> {\n"
                "    T process(T input);\n"
                "    String getContractIdentifier();\n"
                "}\n\n"
                "class String%%ENTITY%%Handler implements %%ENTITY%%Provider<String> {\n"
                "    public String process(String input) {\n"
                "        return \"[ENHANCED: \" + input.toUpperCase() + \"]\";\n"
                "    }\n"
                "    public String getContractIdentifier() { return \"GENERIC-%%TOPIC%%\"; }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== %%TOPIC%% Generic Provider Architecture (Advanced L1) ===\");\n"
                "        %%ENTITY%%Provider<String> provider = new String%%ENTITY%%Handler();\n"
                "        System.out.println(\"Contract: \" + provider.getContractIdentifier());\n"
                "        System.out.println(\"Processed: \" + provider.process(\"kernel payload\"));\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} Generic Architecture", ["Generic Provider Interface", "Concrete Type Implementation", "Contract Method", "Type-Safe Execution"], fill(raw)
        elif sub_lvl == "2":
            raw = (
                "interface %%ENTITY%%Strategy {\n"
                "    void executeStrategy(String payload);\n"
                "}\n\n"
                "class Fast%%ENTITY%%Strategy implements %%ENTITY%%Strategy {\n"
                "    public void executeStrategy(String payload) {\n"
                "        System.out.println(\"Executing FAST strategy on: \" + payload);\n"
                "    }\n"
                "}\n\n"
                "class Robust%%ENTITY%%Strategy implements %%ENTITY%%Strategy {\n"
                "    public void executeStrategy(String payload) {\n"
                "        System.out.println(\"Executing ROBUST validated strategy on: \" + payload);\n"
                "    }\n"
                "}\n\n"
                "class %%ENTITY%%Context {\n"
                "    private %%ENTITY%%Strategy strategy;\n"
                "    public %%ENTITY%%Context(%%ENTITY%%Strategy s) { strategy = s; }\n"
                "    public void execute(String data) { strategy.executeStrategy(data);\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== %%TOPIC%% Strategy Architecture (Advanced L2) ===\");\n"
                "        %%ENTITY%%Context ctx = new %%ENTITY%%Context(new Robust%%ENTITY%%Strategy());\n"
                "        ctx.execute(\"Payload Cluster Alpha\");\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} Strategy Architecture", ["Strategy Interface", "Concrete Execution Algorithms", "Context Dispatcher", "Modular Decoupling"], fill(raw)
        else: # L3
            raw = (
                "class %%ENTITY%%Exception extends Exception {\n"
                "    private String errorCode;\n"
                "    public %%ENTITY%%Exception(String code, String msg) { super(msg); errorCode = code; }\n"
                "    public String getErrorCode() { return errorCode; }\n"
                "}\n\n"
                "class %%ENTITY%%EnterpriseAudit {\n"
                "    public static void auditTransaction(String txId, String op) throws %%ENTITY%%Exception {\n"
                "        if (txId == null || txId.isEmpty()) {\n"
                "            throw new %%ENTITY%%Exception(\"ERR-001\", \"Invalid transaction identifier\");\n"
                "        }\n"
                "        System.out.printf(\"[Audit #%s] Successfully committed operation '%s' on %%TOPIC%% service.%n\", txId, op);\n"
                "    }\n"
                "}\n\n"
                "public class Main {\n"
                "    public static void main(String[] args) {\n"
                "        System.out.println(\"=== Enterprise Multi-Class Architecture (Advanced L3) ===\");\n"
                "        try {\n"
                "            %%ENTITY%%EnterpriseAudit.auditTransaction(\"TX-9842\", \"Execute Core Pipeline\");\n"
                "        } catch (%%ENTITY%%Exception e) {\n"
                "            System.err.println(\"Audit Error (\" + e.getErrorCode() + \"): \" + e.getMessage());\n"
                "        }\n"
                "    }\n"
                "}\n"
            )
            return f"{clean_topic} Enterprise Architecture", ["Custom Domain Exception", "Audit Enterprise Service", "Transaction Validation", "Telemetry Resolution"], fill(raw)


# =========================================================================
# MAIN JAVA DISPATCHER
# =========================================================================

SPECIALIZED_JAVA_TOPICS = {
    "stack": get_java_stack,
    "array": get_java_array,
    "loop": get_java_loop,
    "linked_list": get_java_linked_list,
    "oop": get_java_oop,
    "file_handling": get_java_file_handling,
    "multithreading": get_java_multithreading,
    "exception_handling": get_java_exception_handling,
}


def is_specialized_java_topic(project: str) -> bool:
    return normalize_java_topic(project) in SPECIALIZED_JAVA_TOPICS


def _normalize_java_category(category: str) -> str:
    raw = str(category or "").lower().strip()
    if "adv" in raw:
        return "advanced"
    if "int" in raw:
        return "intermediate"
    return "beginner"


def _normalize_java_sub_level(sub_lvl: str) -> str:
    raw = str(sub_lvl or "").lower().strip()
    m = re.search(r"(?:^|[\s_-])(?:level\s*|l)?([123])(?:$|[\s_-])", raw)
    return m.group(1) if m else "1"


def _pick_java_expected_token(chunk: str) -> str:
    for line in chunk.splitlines():
        t = line.strip()
        if t and not t.startswith("//") and not t.startswith("/*") and not t.startswith("*"):
            if t not in ("{", "}", "};"):
                return t[:80]
    for line in chunk.splitlines():
        if line.strip():
            return line.strip()[:80]
    return "public class Main"


def _split_java_code_into_steps(
    code: str,
    project: str,
    title: str,
    reqs: List[str],
    cat: str,
    sub: str,
) -> List[Dict[str, Any]]:
    normalized = (code or "").replace("\r\n", "\n").replace("\r", "\n").rstrip() + "\n"
    lines = normalized.split("\n")
    non_empty = [l for l in lines if l.strip()]
    if len(non_empty) <= 1:
        tok = _pick_java_expected_token(normalized)
        return [{
            "token": tok,
            "insert": normalized,
            "title": f"Java {project} - {title}",
            "instruction": f"Implement {cat.capitalize()} Level {sub} {project} program.",
            "explanation": f"Teaches {title} with authentic Java architecture.",
            "why": f"Key learning objective for {project} at {cat.capitalize()} Level {sub}.",
            "type": "structure",
        }]

    target_units = 4 if len(non_empty) <= 16 else 5 if len(non_empty) <= 32 else 6
    min_lines = max(2, len(lines) // target_units)
    chunks: List[str] = []
    current: List[str] = []
    brace_depth = 0

    for i, line in enumerate(lines):
        trimmed = line.strip()
        current.append(line)
        scrubbed = re.sub(r'"(?:\\.|[^"\\])*"', "", trimmed)
        for ch in scrubbed:
            if ch == "{":
                brace_depth += 1
            elif ch == "}":
                brace_depth = max(0, brace_depth - 1)

        is_last = i == len(lines) - 1
        is_import_end = trimmed.startswith("import ") and i + 1 < len(lines) and lines[i + 1].strip() == ""
        is_boundary = (
            (brace_depth == 0 and trimmed == "}")
            or (trimmed == "" and sum(1 for l in current if l.strip()) >= min_lines)
            or (len(current) >= min_lines + 2 and (trimmed.endswith(";") or trimmed.endswith("}")))
        )
        if not is_last and (is_import_end or is_boundary) and any(l.strip() for l in current):
            chunks.append("\n".join(current) + "\n")
            current = []

    if any(l.strip() for l in current):
        chunks.append("\n".join(current).rstrip() + "\n")

    if len(chunks) == 1 and len(non_empty) >= 2:
        mid = max(1, len(lines) // 2)
        chunks = ["\n".join(lines[:mid]) + "\n", "\n".join(lines[mid:]).rstrip() + "\n"]

    while len(chunks) > 7:
        tail = chunks.pop()
        chunks[-1] = chunks[-1] + tail

    steps: List[Dict[str, Any]] = []
    for idx, chunk in enumerate(chunks):
        token = _pick_java_expected_token(chunk)
        step_title = reqs[idx] if idx < len(reqs) else f"Part {idx + 1}"
        if token.startswith("import "):
            step_title = "Imports & Setup"
            step_type = "keyword"
        elif "public class Main" in token:
            step_title = "Main Entry Point"
            step_type = "structure"
        elif re.match(r"^(?:public\s+)?(?:abstract\s+)?(?:class|interface|record)\s+", token):
            step_title = f"Define {token.split('{')[0].strip()}"
            step_type = "structure"
        elif "public static void main" in token:
            step_title = "Main Method Execution"
            step_type = "method"
        elif idx == len(chunks) - 1:
            step_title = "Driver & Output Verification"
            step_type = "statement"
        else:
            step_type = "statement"

        steps.append({
            "token": token,
            "insert": chunk,
            "title": f"{step_title} ({cat.capitalize()} L{sub})",
            "instruction": f"Step {idx + 1}: Add code for {step_title}, starting with `{token}`.",
            "explanation": f"Part {idx + 1} of {len(chunks)} for {title} ({cat.capitalize()} Level {sub}).",
            "why": f"Core requirement for {project} at {cat.capitalize()} Level {sub}.",
            "type": step_type,
        })

    return steps


def get_java_dictator_program(project: str, category: str, sub_lvl: str) -> Dict[str, Any]:
    task = normalize_java_topic(project)
    cat = _normalize_java_category(category)
    sub = _normalize_java_sub_level(sub_lvl)

    if task in SPECIALIZED_JAVA_TOPICS:
        title, reqs, code = SPECIALIZED_JAVA_TOPICS[task](cat, sub)
    else:
        title, reqs, code = synthesize_java_dynamic_program(project, cat, sub)

    steps = _split_java_code_into_steps(code, project, title, reqs, cat, sub)

    return {
        "lang_name": "Java",
        "requirements": reqs,
        "steps": steps,
        "files": [{"name": "Main.java", "content": code}],
    }
