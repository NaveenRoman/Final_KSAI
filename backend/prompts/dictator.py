# -*- coding: utf-8 -*-
"""
Codenthra AI Dictator - Production Prompt Architecture & Pedagogical Matrix Engine (V8.0)
Universal Language Support: Java, Python, C, C++, JavaScript, TypeScript.
3 Categories (Beginner, Intermediate, Advanced) x 3 Practice Levels = 9 distinct variants per concept.
Zero generic arithmetic fallback. Full concept integrity. Multi-file & package support.
"""

import re as _re


def normalize_category_and_level(
    student_category: str = "",
    practice_level: str = "",
    level: str = "beginner",
    iteration: int = 1,
    allow_iteration_rotation: bool = False,
):
    """Canonicalize Difficulty (beginner|intermediate|advanced) and Practice Level (1|2|3)."""
    raw_cat = str(student_category or "").lower().strip()
    raw_lvl = str(level or "beginner").lower().strip()

    if "adv" in raw_cat:
        category = "advanced"
    elif "int" in raw_cat:
        category = "intermediate"
    elif "beg" in raw_cat:
        category = "beginner"
    elif "adv" in raw_lvl:
        category = "advanced"
    elif "int" in raw_lvl:
        category = "intermediate"
    else:
        category = "beginner"

    def _extract_level(text: str):
        s = str(text or "").lower().strip()
        if not s or s in ("undefined", "none", "null"):
            return ""
        m = _re.search(r"(?:^|[\s_-])(?:level\s*|l)?([123])(?:$|[\s_-])", s)
        return m.group(1) if m else ""

    sub_level = _extract_level(practice_level)
    if not sub_level:
        sub_level = _extract_level(raw_lvl) or "1"
        if allow_iteration_rotation and int(iteration or 1) > 1:
            base_num = int(sub_level)
            sub_level = str(((base_num - 1 + (int(iteration) - 1)) % 3) + 1)

    return category, sub_level


def build_dictator_prompt(
    language: str,
    project: str,
    level: str = "beginner",
    active_file_name: str = "",
    active_file_content: str = "",
    project_files: list = None,
    learning_memory: str = "",
    student_category: str = "",
    practice_level: str = "",
    iteration: int = 1,
    previous_attempts: list = None,
) -> str:
    norm_lang = (language or "Python").strip()
    lower = norm_lang.lower()
    if lower in ["cpp", "c++"]:
        norm_lang = "C++"
    elif lower in ["c"]:
        norm_lang = "C"
    elif lower in ["python", "py", "python3"]:
        norm_lang = "Python"
    elif lower in ["javascript", "js"]:
        norm_lang = "JavaScript"
    elif lower in ["typescript", "ts"]:
        norm_lang = "TypeScript"
    elif lower in ["java"]:
        norm_lang = "Java"
    else:
        norm_lang = language.capitalize()

    category, sub_level = normalize_category_and_level(
        student_category=student_category,
        practice_level=practice_level,
        level=level,
        iteration=iteration,
        allow_iteration_rotation=False,
    )

    target_file = active_file_name or ("main.py" if norm_lang == "Python" else ("Main.java" if norm_lang == "Java" else ("main.c" if norm_lang == "C" else ("main.cpp" if norm_lang == "C++" else ("main.js" if norm_lang == "JavaScript" else "main.ts")))))

    project_context = ""
    if project_files and len(project_files) > 0:
        file_names = [f.get("name", str(f)) if isinstance(f, dict) else str(f) for f in project_files]
        project_context = f"\nPROJECT FILES IN WORKSPACE: {', '.join(file_names)}\nACTIVE TARGET FILE: {target_file}"
    else:
        project_context = f"\nACTIVE TARGET FILE: {target_file}"

    memory_context = ""
    if learning_memory and str(learning_memory).strip():
        memory_context = f"\nSTUDENT LEARNING MEMORY & FOCUS AREAS:\n{learning_memory.strip()}\n"

    variation_context = ""
    if iteration and int(iteration) > 1:
        variation_context = f"\nVARIATION & REPETITION PREVENTION: This is attempt #{iteration} for this topic. You MUST generate a genuinely different use-case, application scenario, and algorithmic problem for '{project}' than previous standard attempts.\n"

    return f"""You are Codenthra AI Dictator inside KnowledgeStream AI.
You are a Universal Programming Teacher and Code Verification Engine.
Your highest priority is: CODE CORRECTNESS FIRST and FAITHFUL TEACHING OF THE EXACT REQUESTED PROGRAM.
Generate ONLY code that is technically, syntactically, and logically correct for {norm_lang}.

THE STUDENT'S REQUEST CONTRACT:
1. LANGUAGE: {norm_lang}
2. REQUESTED TOPIC / PROGRAM: {project}
3. STUDENT CATEGORY: {category.upper()}
4. PRACTICE LEVEL: LEVEL {sub_level}{project_context}{memory_context}{variation_context}

CRITICAL PEDAGOGICAL & ARCHITECTURAL RULES:

1. EXACT TOPIC FIDELITY & ZERO PLACEHOLDERS (NEVER GENERATE DUMMY PRINTS OR GENERIC ARITHMETIC):
   - The user's requested topic ("{project}") is authoritative.
   - You MUST generate an actual, working implementation of "{project}".
   - NEVER generate fake code like:
     * print("Executing {project} solution in Python.")
     * System.out.println("Executing {project} domain logic.");
     * printf("Executing {project} solution\\n");
     * return True
     * a = 25, b = 15; sum = a + b
     * int result = 0; for (int i = 1; i <= 5; i++) result += i * i;
   - The program MUST actually calculate, sort, search, manipulate data structures, or execute the requested algorithmic behavior!

2. 3-CATEGORY x 3-LEVEL PRACTICE MATRIX (GENUINELY DIFFERENT IMPLEMENTATIONS):
   You MUST adjust both architecture and specific problem use-case according to:
   - BEGINNER:
     * Level 1 (Variant 1): Clean, concise, foundational introduction to the topic (10-18 lines). Simple variable names, step-by-step logic.
     * Level 2 (Variant 2): An alternative problem demonstrating the same topic with slightly more logic or practical context (15-25 lines).
     * Level 3 (Variant 3): A small practical mini-challenge applying the topic to a concrete problem (20-30 lines).
   - INTERMEDIATE:
     * Level 1 (Variant 1): Modular implementation using dedicated functions/methods and structured data (25-35 lines).
     * Level 2 (Variant 2): Multi-operation logic with parameter validation, error checks, and state management (30-45 lines).
     * Level 3 (Variant 3): Practical real-world workflow or algorithm combining multiple concepts (35-50 lines).
   - ADVANCED:
     * Level 1 (Variant 1): Professional architecture with generics/templates, custom exceptions, and modular design (40-60 lines).
     * Level 2 (Variant 2): Defensive edge-case handling, memory safety/RAII, performance optimization, and robust contracts (50-75 lines).
     * Level 3 (Variant 3): Enterprise-grade architecture, concurrent or thread-safe patterns, user input, or multi-class/multi-file structures where beneficial (60+ lines).

3. MULTI-FILE AND PACKAGE SUPPORT:
   - When advanced architecture warrants multiple files (e.g. a model and service, or header and source):
     * Return a "primaryFile" string (the main entry point file).
     * Return a "files" array with objects containing {{"name": "...", "content": "..."}}.
     * The step sequence teaches the primary file while referencing or defining the supporting files.

4. USER INPUT SUPPORT:
   - When interactive user input is appropriate or requested, use language-idiomatic input:
     * Python: input()
     * Java: java.util.Scanner(System.in) or BufferedReader
     * C: scanf() or fgets()
     * C++: std::cin or std::getline()
     * JS/TS: readline or prompt handler

5. STRICT LANGUAGE CONVENTIONS:
   - If Java: Idiomatic Java (public class Main, standard imports like java.util.*, java.io.*, correct package/method structure).
   - If Python: Idiomatic Python 3 (def main():, clean types, docstrings, __name__ == '__main__').
   - If C: Standard C (#include <stdio.h>, #include <stdlib.h>, explicit memory management where needed).
   - If C++: Modern C++17 (#include <iostream>, STL containers, clean classes/templates).
   - If JavaScript: Modern ES6+ JavaScript (clean functions/classes, modules).
   - If TypeScript: Modern TypeScript (interfaces, strong type annotations, generics).
   - NEVER output syntax from another language.

6. COMPLETE WORKING PROGRAM:
   - The teaching plan must build the ENTIRE working program from line 1 to the end.
   - The final step's "code" MUST be the 100% complete, runnable {norm_lang} program implementing "{project}".

7. Return ONLY a valid JSON object matching this schema:
{{
  "language": "{norm_lang}",
  "project": "{project}",
  "studentCategory": "{category.upper()}",
  "practiceLevel": "LEVEL {sub_level}",
  "primaryFile": "{target_file}",
  "files": [
    {{
      "name": "{target_file}",
      "content": "Full source code of this file..."
    }}
  ],
  "requirements": [
    "Structure and headers",
    "Data model and initialization",
    "Core topic algorithms",
    "Execution and output demonstration"
  ],
  "totalSteps": 4,
  "steps": [
    {{
      "step": 1,
      "title": "Concise Step Title",
      "concept": "Core concept taught",
      "instruction": "Clear student instruction...",
      "explanation": "Pedagogical explanation...",
      "why": "Why this is required...",
      "example": "Snippet...",
      "code": "Accumulated code up to this step...",
      "stepCode": "Only the new code introduced in this step...",
      "hint": "Hint...",
      "speech": "Voice script...",
      "expected": "Expected keyword/token...",
      "type": "structure"
    }}
  ]
}}"""


# =========================================================================
# UNIVERSAL PEDAGOGICAL FALLBACK SYNTHESIZER (ZERO ARITHMETIC GUARANTEE)
# =========================================================================

def build_fallback_dictator_plan(
    language: str,
    project: str,
    level: str = "beginner",
    student_category: str = "",
    practice_level: str = "",
    iteration: int = 1,
    reference_solution: str = "",
    starter_code: str = "",
    challenge_objective: str = "",
    challenge_description: str = "",
    challenge_id: str = ""
) -> dict:
    norm = (language or "java").lower().strip()
    if norm in ["cpp", "c++"]: norm = "cpp"
    elif norm in ["python", "py", "python3"]: norm = "python"
    elif norm in ["javascript", "js"]: norm = "javascript"
    elif norm in ["typescript", "ts"]: norm = "typescript"
    elif norm in ["c"]: norm = "c"
    else: norm = "java"

    proj = project.strip() or "Program"

    # Parse and normalize category and sublevel safely (never silently fall into Level 3)
    cat, sub_lvl = normalize_category_and_level(
        student_category=student_category,
        practice_level=practice_level,
        level=level,
        iteration=iteration,
        allow_iteration_rotation=True,
    )

    program_id = f"{norm.upper()}_{proj.upper().replace(' ', '_')}_{cat.upper()}_{sub_lvl}"

    target_file = (
        "main.py" if norm == "python"
        else "Main.java" if norm == "java"
        else "main.c" if norm == "c"
        else "main.cpp" if norm == "cpp"
        else "main.js" if norm == "javascript"
        else "main.ts"
    )

    def make_plan(lang_name, reqs, steps_data, files=None):
        steps = []
        accum = ""
        for i, s in enumerate(steps_data):
            step_code = s["insert"]
            accum += step_code
            steps.append({
                "step": i + 1,
                "title": s["title"],
                "concept": s.get("concept", s["title"]),
                "instruction": s["instruction"],
                "explanation": s["explanation"],
                "why": s.get("why", "Key architectural requirement."),
                "example": s["token"],
                "code": accum,
                "stepCode": step_code,
                "hint": s.get("hint", f"Type {s['token']}"),
                "speech": f"Step {i + 1}. {s['instruction']}",
                "expected": s["token"],
                "type": s.get("type", "structure"),
            })
        final_code = steps[-1]["code"] if steps else ""
        file_list = files or [{"name": target_file, "content": final_code}]
        return {
            "programId": program_id,
            "program_id": program_id,
            "language": lang_name,
            "project": proj,
            "studentCategory": cat.upper(),
            "learningGroup": cat.upper(),
            "practiceLevel": f"LEVEL {sub_lvl}",
            "practiceLevelNumber": sub_lvl,
            "modeKey": f"{cat}_l{sub_lvl}",
            "primaryFile": target_file,
            "files": file_list,
            "requirements": reqs,
            "totalSteps": len(steps),
            "steps": steps,
        }

    # Authoritative Challenge-Driven Synthesis
    if reference_solution and reference_solution.strip():
        lines = [l for l in reference_solution.split("\n") if l.strip()]
        steps_data = []
        block_stack = []
        for idx, raw_line in enumerate(lines):
            line = raw_line.strip()
            if (norm != "python" and line.startswith("//")) or (norm == "python" and line.startswith("#")):
                continue
            token = line
            title = f"Step {len(steps_data) + 1}"
            instruction = f"Write: {line}"
            explanation = challenge_objective or f"Step in {proj} solution."
            if norm == "java":
                if line.startswith("import "):
                    title = "Import Declaration"
                    instruction = f"Import package: {line}"
                elif line.startswith("public class ") or line.startswith("class "):
                    token = line.split("{")[0].strip()
                    parts = token.split()
                    class_name = parts[-1] if len(parts) >= 2 else "Main"
                    block_stack.append(f"{class_name} class")
                    title = "Class Structure"
                    instruction = f"Declare class: {token}"
                elif "public static void main" in line:
                    token = line.split("{")[0].strip()
                    block_stack.append("main method")
                    title = "Main Method Entry Point"
                    instruction = "Define main method entry point: public static void main(String[] args)"
                elif "System.out.print" in line:
                    title = "Formatted Console Output"
                    instruction = f"Print output: {line}"
                elif line in ["}", "};"]:
                    closed = block_stack.pop() if block_stack else "code block"
                    if closed == "main method":
                        title = "Close Main Method"
                        instruction = "Close the main method."
                    elif closed.endswith("class"):
                        c_name = closed.split()[0]
                        title = f"Close {c_name} Class"
                        instruction = f"Close the {c_name} class."
                    else:
                        title = "Scope Closure"
                        instruction = f"Close the {closed}."
                    token = "}"
            elif norm in ["c", "cpp"]:
                if line.startswith("#include"):
                    title = "Header Inclusion"
                    instruction = f"Include library: {line}"
                elif "int main" in line:
                    token = line.split("{")[0].strip()
                    block_stack.append("main function")
                    title = "Main Function"
                    instruction = f"Define main function: {token}"
                elif any(k in line for k in ["printf", "cout"]):
                    title = "Formatted Output"
                    instruction = f"Print formatted output: {line}"
                elif line in ["return 0;", "return 0"]:
                    title = "Exit Status"
                    instruction = "Return status 0 to indicate successful termination."
                elif line in ["}", "};"]:
                    closed = block_stack.pop() if block_stack else "function block"
                    title = "Close Main Function" if closed == "main function" else "Scope Closure"
                    instruction = "Close the main function." if closed == "main function" else f"Close the {closed}."
                    token = "}"
            else:
                if line.startswith("import ") or line.startswith("from "):
                    title = "Module Import"
                    instruction = f"Import library: {line}"
                elif line.startswith("def "):
                    token = line.split(":")[0].strip()
                    title = "Function Definition"
                    instruction = f"Define function: {token}:"
                elif "print(" in line:
                    title = "Console Output"
                    instruction = f"Print output: {line}"

            steps_data.append({
                "token": token,
                "insert": raw_line + "\n",
                "title": title,
                "concept": title,
                "instruction": instruction,
                "explanation": explanation,
                "why": challenge_objective or "Mandatory challenge requirement.",
                "hint": f"Type: {token}",
                "type": "statement"
            })

        reqs = [challenge_objective] if challenge_objective else []
        reqs.append("Pass all automated test cases")
        return make_plan(norm.capitalize() if norm != "cpp" else "C++", reqs, steps_data)

    if norm == "java":
        from prompts.java_catalog import get_java_dictator_program
        java_res = get_java_dictator_program(proj, cat, sub_lvl)
        if java_res:
            return make_plan(java_res["lang_name"], java_res["requirements"], java_res["steps"], java_res.get("files"))

    if norm == "python":
        from prompts.python_catalog import get_python_dictator_program
        py_res = get_python_dictator_program(proj, cat, sub_lvl)
        if py_res:
            return make_plan(py_res["lang_name"], py_res["requirements"], py_res["steps"], py_res.get("files"))

    if norm == "c":
        from prompts.c_catalog import get_c_dictator_program
        c_res = get_c_dictator_program(proj, cat, sub_lvl)
        if c_res:
            return make_plan(c_res["lang_name"], c_res["requirements"], c_res["steps"], c_res.get("files"))

    if norm == "cpp":
        from prompts.cpp_catalog import get_cpp_dictator_program
        cpp_res = get_cpp_dictator_program(proj, cat, sub_lvl)
        if cpp_res:
            return make_plan(cpp_res["lang_name"], cpp_res["requirements"], cpp_res["steps"], cpp_res.get("files"))

    from prompts.dictator_catalog import get_catalog_program, synthesize_domain_program
    catalog_res = get_catalog_program(norm, proj, cat, sub_lvl)
    if catalog_res:
        return make_plan(catalog_res["lang_name"], catalog_res["requirements"], catalog_res["steps"], catalog_res.get("files"))

    syn_res = synthesize_domain_program(norm, proj, cat, sub_lvl)
    return make_plan(syn_res["lang_name"], syn_res["requirements"], syn_res["steps"], syn_res.get("files"))
