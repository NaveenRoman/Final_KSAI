/**
 * Codexa AI — Screen Mentor Phase 2.5 Stage C: Universal Development Environment Registry
 * Centralized registry defining recognition profiles for 28+ development applications,
 * 19 programming languages, and 35+ frameworks/technologies.
 * Implements decoupled classification and strict visual disambiguation.
 */

import {
  DevelopmentDomain,
  FrameAnalysisContext,
  IDEName,
  UniversalRecognitionResult,
} from "./types";
import type { EpistemicStatus } from "../context/types";

// =============================================================================
// APPLICATION PROFILES
// =============================================================================

export interface ApplicationProfile {
  id: string;
  displayName: IDEName;
  category: "editor" | "ai_datascience" | "game_dev" | "dev_tool" | "terminal" | "generic";
  defaultDomain: DevelopmentDomain;
  tokens: string[];
  exclusionTokens?: string[];
  geometryCheck?: (context: FrameAnalysisContext) => number; // 0.0 to 1.0 bonus
}

export const APPLICATION_REGISTRY: ApplicationProfile[] = [
  // ---------------------------------------------------------------------------
  // A. IDEs and Code Editors
  // ---------------------------------------------------------------------------
  {
    id: "android_studio",
    displayName: "Android Studio",
    category: "editor",
    defaultDomain: "mobile_development",
    tokens: [
      "android studio",
      "logcat",
      "device manager",
      "running devices",
      "androidmanifest.xml",
      "build.gradle",
      "res/layout",
      "app inspection",
      "avd manager",
      "sdk manager",
      "app/src/main",
    ],
    geometryCheck: (ctx) => {
      let bonus = 0;
      if (ctx.regionalColors?.hasJetBrainsDarcula) bonus += 0.15;
      if (ctx.regionalColors?.hasJetBrainsDualToolbars) bonus += 0.25;
      if (ctx.regionalColors?.hasJetBrainsGreenRunCluster) bonus += 0.2;
      return bonus;
    },
  },
  {
    id: "visual_studio",
    displayName: "Microsoft Visual Studio",
    category: "editor",
    defaultDomain: "desktop_systems",
    tokens: [
      "microsoft visual studio",
      "visual studio",
      "solution explorer",
      "error list",
      "package manager console",
      "git changes",
      ".sln",
      ".csproj",
      ".vcxproj",
      "diagnostic tools",
      "build solution",
      "any cpu",
      "attach to process",
      "server explorer",
    ],
    exclusionTokens: ["visual studio code", "vs code", "code - oss"],
    geometryCheck: (ctx) => {
      return ctx.regionalColors?.hasVsPurpleAccent ? 0.35 : 0;
    },
  },
  {
    id: "vs_code",
    displayName: "Visual Studio Code",
    category: "editor",
    defaultDomain: "general_programming",
    tokens: [
      "visual studio code",
      "vs code",
      "code - oss",
      "toggle primary side bar",
      "launch.json",
      "settings.json",
      "command palette",
      "split editor right",
      "run and debug",
    ],
    exclusionTokens: [
      "antigravity",
      "google antigravity",
      "agy",
      ".gemini/antigravity",
      "cursor editor",
      "cursor tab",
      "copilot++",
      "composer",
      ".cursorrules",
      "chat with codebase",
    ],
    geometryCheck: (ctx) => {
      return ctx.regionalColors?.hasVsCodeActivityBar ? 0.35 : 0;
    },
  },
  {
    id: "antigravity",
    displayName: "Antigravity",
    category: "editor",
    defaultDomain: "general_programming",
    tokens: [
      "antigravity",
      "google antigravity",
      "antigravity ide",
      "agy",
      ".gemini/antigravity",
      "antigravity-x64",
    ],
    geometryCheck: (ctx) => {
      return ctx.regionalColors?.hasVsCodeActivityBar ? 0.15 : 0;
    },
  },
  {
    id: "intellij_idea",
    displayName: "IntelliJ IDEA",
    category: "editor",
    defaultDomain: "general_programming",
    tokens: [
      "intellij idea",
      "intellij",
      "project structure",
      "maven projects",
      "pom.xml",
      "run configurations",
    ],
    exclusionTokens: ["android studio", "androidmanifest", "logcat", "device manager"],
    geometryCheck: (ctx) => {
      let bonus = 0;
      if (ctx.regionalColors?.hasJetBrainsDarcula) bonus += 0.15;
      if (ctx.regionalColors?.hasJetBrainsDualToolbars) bonus += 0.2;
      return bonus;
    },
  },
  {
    id: "pycharm",
    displayName: "PyCharm",
    category: "editor",
    defaultDomain: "ai_data_science",
    tokens: [
      "pycharm",
      "pycharm professional",
      "pycharm community",
      "python interpreter",
      "virtualenv",
      "pipenv",
      "conda environment",
    ],
    geometryCheck: (ctx) => {
      return ctx.regionalColors?.hasJetBrainsDarcula ? 0.2 : 0;
    },
  },
  {
    id: "eclipse",
    displayName: "Eclipse",
    category: "editor",
    defaultDomain: "general_programming",
    tokens: [
      "eclipse ide",
      "eclipse workspace",
      "package explorer",
      "eclipse foundation",
      ".classpath",
      ".project",
    ],
  },
  {
    id: "xcode",
    displayName: "Xcode",
    category: "editor",
    defaultDomain: "mobile_development",
    tokens: [
      "xcode",
      "xcworkspace",
      "xcodeproj",
      "storyboard",
      "swiftui",
      "ios simulator",
      "interface builder",
    ],
  },
  {
    id: "cursor",
    displayName: "Cursor",
    category: "editor",
    defaultDomain: "general_programming",
    tokens: [
      "cursor editor",
      "cursor tab",
      "copilot++",
      "composer",
      "cmd+k",
      ".cursorrules",
      "chat with codebase",
    ],
  },
  {
    id: "netbeans",
    displayName: "NetBeans",
    category: "editor",
    defaultDomain: "general_programming",
    tokens: ["netbeans", "apache netbeans", "nbproject"],
  },
  {
    id: "codexa_editor",
    displayName: "Codexa Editor",
    category: "editor",
    defaultDomain: "web_development",
    tokens: [
      "codexa",
      "knowledgestream",
      "screen mentor studio",
      "screen mentor",
      "interactive challenge",
    ],
  },

  // ---------------------------------------------------------------------------
  // B. Artificial Intelligence and Data Science Environments
  // ---------------------------------------------------------------------------
  {
    id: "jupyter_notebook",
    displayName: "Jupyter Notebook",
    category: "ai_datascience",
    defaultDomain: "ai_data_science",
    tokens: [
      "jupyter notebook",
      "jupyter",
      "in [ ]:",
      "out [ ]:",
      "in [",
      "out [",
      "kernel -> restart",
      "trusted notebook",
      "run cell",
    ],
    exclusionTokens: ["jupyterlab", "google colaboratory", "colab"],
  },
  {
    id: "jupyterlab",
    displayName: "JupyterLab",
    category: "ai_datascience",
    defaultDomain: "ai_data_science",
    tokens: [
      "jupyterlab",
      "jupyter lab",
      "launcher",
      "running terminals and kernels",
    ],
    exclusionTokens: ["google colaboratory", "colab"],
  },
  {
    id: "google_colab",
    displayName: "Google Colab",
    category: "ai_datascience",
    defaultDomain: "ai_data_science",
    tokens: [
      "google colaboratory",
      "colab",
      "colaboratory",
      "connect to runtime",
      "ram / disk",
      "t4 gpu",
    ],
  },
  {
    id: "kaggle_notebooks",
    displayName: "Kaggle Notebooks",
    category: "ai_datascience",
    defaultDomain: "ai_data_science",
    tokens: ["kaggle", "kaggle notebook", "kaggle kernels", "add input", "accelerator"],
  },
  {
    id: "anaconda_navigator",
    displayName: "Anaconda Navigator",
    category: "ai_datascience",
    defaultDomain: "ai_data_science",
    tokens: ["anaconda navigator", "conda environment", "anaconda prompt", "base (root)"],
  },

  // ---------------------------------------------------------------------------
  // C. Game Development Environments
  // ---------------------------------------------------------------------------
  {
    id: "roblox_studio",
    displayName: "Roblox Studio",
    category: "game_dev",
    defaultDomain: "game_development",
    tokens: [
      "roblox studio",
      "explorer",
      "properties",
      "toolbox",
      "workspace.part",
      "serverstorage",
      "replicatedstorage",
    ],
  },
  {
    id: "unity",
    displayName: "Unity",
    category: "game_dev",
    defaultDomain: "game_development",
    tokens: [
      "unity",
      "unity editor",
      "hierarchy",
      "inspector",
      "scene",
      "game view",
      "assets/scenes",
    ],
  },
  {
    id: "unreal_engine",
    displayName: "Unreal Engine",
    category: "game_dev",
    defaultDomain: "game_development",
    tokens: [
      "unreal engine",
      "ue5",
      "ue4",
      "content browser",
      "outliner",
      "details panel",
      "blueprints",
    ],
  },
  {
    id: "godot",
    displayName: "Godot",
    category: "game_dev",
    defaultDomain: "game_development",
    tokens: ["godot engine", "godot", "scene tree", "node2d", "node3d", "gdscript"],
  },

  // ---------------------------------------------------------------------------
  // D. Development Tools
  // ---------------------------------------------------------------------------
  {
    id: "github_desktop",
    displayName: "GitHub Desktop",
    category: "dev_tool",
    defaultDomain: "devops_cloud",
    tokens: [
      "github desktop",
      "current repository",
      "current branch",
      "commit to main",
      "fetch origin",
      "pull request",
    ],
  },
  {
    id: "postman",
    displayName: "Postman",
    category: "dev_tool",
    defaultDomain: "web_development",
    tokens: ["postman", "collections", "environments", "body", "headers", "send request"],
  },
  {
    id: "docker_desktop",
    displayName: "Docker Desktop",
    category: "dev_tool",
    defaultDomain: "devops_cloud",
    tokens: ["docker desktop", "containers", "images", "volumes", "docker-compose", "engine running"],
  },
  {
    id: "powershell",
    displayName: "PowerShell",
    category: "terminal",
    defaultDomain: "devops_cloud",
    tokens: ["powershell", "pwsh", "windows powershell", "ps c:\\"],
  },
  {
    id: "command_prompt",
    displayName: "Command Prompt",
    category: "terminal",
    defaultDomain: "desktop_systems",
    tokens: ["command prompt", "cmd.exe", "c:\\windows\\system32\\cmd.exe"],
  },
  {
    id: "windows_terminal",
    displayName: "Windows Terminal",
    category: "terminal",
    defaultDomain: "devops_cloud",
    tokens: ["windows terminal", "wt.exe"],
  },
  {
    id: "browser_devtools",
    displayName: "Browser Developer Tools",
    category: "dev_tool",
    defaultDomain: "web_development",
    tokens: ["developer tools", "devtools", "elements", "console", "network", "sources", "lighthouse"],
  },
  {
    id: "database_tool",
    displayName: "Database Management Tool",
    category: "dev_tool",
    defaultDomain: "database_development",
    tokens: ["pgadmin", "dbeaver", "mysql workbench", "mongodb compass", "sqlite browser", "tableplus"],
  },
  {
    id: "unknown_ide",
    displayName: "Unknown IDE",
    category: "generic",
    defaultDomain: "general_programming",
    tokens: [],
  },
];

// =============================================================================
// PROGRAMMING LANGUAGE PROFILES
// =============================================================================

export interface LanguageProfile {
  id: string;
  name: string;
  extensions: string[];
  syntaxTokens: string[];
}

export const LANGUAGE_REGISTRY: LanguageProfile[] = [
  {
    id: "java",
    name: "Java",
    extensions: [".java"],
    syntaxTokens: ["public class", "implements", "package ", "import java.", "System.out.println"],
  },
  {
    id: "kotlin",
    name: "Kotlin",
    extensions: [".kt", ".kts"],
    syntaxTokens: ["fun ", "val ", "var ", "import kotlinx.", "suspend fun"],
  },
  {
    id: "dart",
    name: "Dart",
    extensions: [".dart"],
    syntaxTokens: ["void main()", "widget", "statelesswidget", "statefulwidget", "import 'package:"],
  },
  {
    id: "python",
    name: "Python",
    extensions: [".py", ".ipynb"],
    syntaxTokens: ["def ", "import ", "from ", "__init__", "self.", "print("],
  },
  {
    id: "javascript",
    name: "JavaScript",
    extensions: [".js", ".jsx", ".mjs", ".cjs"],
    syntaxTokens: ["const ", "let ", "function", "console.log", "export default", "require("],
  },
  {
    id: "typescript",
    name: "TypeScript",
    extensions: [".ts", ".tsx"],
    syntaxTokens: ["interface ", "type ", "export type", ": string", ": number", ": boolean"],
  },
  {
    id: "c",
    name: "C",
    extensions: [".c", ".h"],
    syntaxTokens: ["#include <stdio.h>", "int main(", "malloc", "free"],
  },
  {
    id: "cpp",
    name: "C++",
    extensions: [".cpp", ".hpp", ".cc"],
    syntaxTokens: ["#include <iostream>", "std::cout", "namespace ", "template<"],
  },
  {
    id: "csharp",
    name: "C#",
    extensions: [".cs"],
    syntaxTokens: ["namespace ", "using System;", "public class", "async Task"],
  },
  {
    id: "html",
    name: "HTML",
    extensions: [".html", ".htm"],
    syntaxTokens: ["<!doctype html>", "<html", "</div>", "<head>"],
  },
  {
    id: "css",
    name: "CSS",
    extensions: [".css", ".scss", ".sass", ".less"],
    syntaxTokens: ["display:", "margin:", "padding:", "color:", "@media"],
  },
  {
    id: "sql",
    name: "SQL",
    extensions: [".sql"],
    syntaxTokens: ["select ", "from ", "where ", "insert into", "create table"],
  },
  {
    id: "php",
    name: "PHP",
    extensions: [".php"],
    syntaxTokens: ["<?php", "namespace ", "use ", "public function", "echo $"],
  },
  {
    id: "go",
    name: "Go",
    extensions: [".go"],
    syntaxTokens: ["package main", "import \"fmt\"", "func ", "struct {"],
  },
  {
    id: "rust",
    name: "Rust",
    extensions: [".rs"],
    syntaxTokens: ["fn main()", "let mut ", "impl ", "pub struct", "use std::"],
  },
  {
    id: "swift",
    name: "Swift",
    extensions: [".swift"],
    syntaxTokens: ["import swiftui", "import uikit", "var body: some view", "func "],
  },
  {
    id: "lua",
    name: "Lua",
    extensions: [".lua"],
    syntaxTokens: ["local ", "function()", "end", "then", "print("],
  },
  {
    id: "bash",
    name: "Bash",
    extensions: [".sh"],
    syntaxTokens: ["#!/bin/bash", "echo ", "fi", "done", "chmod "],
  },
  {
    id: "powershell",
    name: "PowerShell",
    extensions: [".ps1", ".psm1"],
    syntaxTokens: ["write-host", "get-item", "param(", "$psversiontable"],
  },
];

// =============================================================================
// FRAMEWORK AND TECHNOLOGY PROFILES
// =============================================================================

export interface FrameworkProfile {
  id: string;
  name: string;
  domain: DevelopmentDomain;
  targetLanguages: string[];
  tokens: string[];
}

export const FRAMEWORK_REGISTRY: FrameworkProfile[] = [
  // Mobile
  {
    id: "flutter",
    name: "Flutter",
    domain: "mobile_development",
    targetLanguages: ["Dart"],
    tokens: ["flutter", "package:flutter", "statelesswidget", "statefulwidget", "pubspec.yaml", "materialapp", "scaffold"],
  },
  {
    id: "android_sdk",
    name: "Android SDK",
    domain: "mobile_development",
    targetLanguages: ["Kotlin", "Java"],
    tokens: ["androidmanifest.xml", "androidx.", "build.gradle", "appcompatactivity", "res/layout"],
  },
  {
    id: "jetpack_compose",
    name: "Jetpack Compose",
    domain: "mobile_development",
    targetLanguages: ["Kotlin"],
    tokens: ["@composable", "androidx.compose", "remember {", "modifier."],
  },
  {
    id: "react_native",
    name: "React Native",
    domain: "mobile_development",
    targetLanguages: ["TypeScript", "JavaScript"],
    tokens: ["react-native", "from 'react-native'", "<view", "<text", "stylesheet.create"],
  },
  {
    id: "firebase",
    name: "Firebase",
    domain: "devops_cloud",
    targetLanguages: ["Dart", "Kotlin", "TypeScript", "JavaScript", "Python"],
    tokens: ["firebase", "firebaseauth", "cloud firestore", "firebase_core", "google-services.json"],
  },

  // Web
  {
    id: "react",
    name: "React",
    domain: "web_development",
    targetLanguages: ["TypeScript", "JavaScript"],
    tokens: ["react", "usestate", "useeffect", "usecontext", "from 'react'", "jsx"],
  },
  {
    id: "nextjs",
    name: "Next.js",
    domain: "web_development",
    targetLanguages: ["TypeScript", "JavaScript"],
    tokens: ["next.js", "next/navigation", "next/image", "app/page.tsx", "next.config.js"],
  },
  {
    id: "angular",
    name: "Angular",
    domain: "web_development",
    targetLanguages: ["TypeScript"],
    tokens: ["@component", "@injectable", "angular/core", "ngmodule"],
  },
  {
    id: "vue",
    name: "Vue",
    domain: "web_development",
    targetLanguages: ["JavaScript", "TypeScript"],
    tokens: ["vue", "createapp", "<template>", "<script setup>", "v-if", "v-for"],
  },
  {
    id: "nodejs",
    name: "Node.js",
    domain: "web_development",
    targetLanguages: ["JavaScript", "TypeScript"],
    tokens: ["node.js", "process.env", "package.json", "require(", "node_modules"],
  },
  {
    id: "express",
    name: "Express",
    domain: "web_development",
    targetLanguages: ["JavaScript", "TypeScript"],
    tokens: ["express", "app.use", "app.get", "express.json()", "res.status"],
  },
  {
    id: "django",
    name: "Django",
    domain: "web_development",
    targetLanguages: ["Python"],
    tokens: ["django", "models.model", "views.py", "urls.py", "manage.py runserver"],
  },
  {
    id: "fastapi",
    name: "FastAPI",
    domain: "web_development",
    targetLanguages: ["Python"],
    tokens: ["fastapi", "from fastapi import", "uvicorn", "@app.get", "@app.post"],
  },
  {
    id: "flask",
    name: "Flask",
    domain: "web_development",
    targetLanguages: ["Python"],
    tokens: ["flask", "from flask import", "render_template", "@app.route"],
  },
  {
    id: "spring_boot",
    name: "Spring Boot",
    domain: "web_development",
    targetLanguages: ["Java", "Kotlin"],
    tokens: ["@springbootapplication", "@restcontroller", "org.springframework", "pom.xml"],
  },
  {
    id: "aspnet",
    name: "ASP.NET",
    domain: "web_development",
    targetLanguages: ["C#"],
    tokens: ["microsoft.aspnetcore", "iwebhostenvironment", "program.cs", "builder.services"],
  },

  // AI & Data Science
  {
    id: "tensorflow",
    name: "TensorFlow",
    domain: "ai_data_science",
    targetLanguages: ["Python"],
    tokens: ["tensorflow", "import tensorflow as tf", "tf.keras", "tf.constant"],
  },
  {
    id: "pytorch",
    name: "PyTorch",
    domain: "ai_data_science",
    targetLanguages: ["Python"],
    tokens: ["torch", "import torch", "torch.nn", "torch.optim", "dataloader"],
  },
  {
    id: "scikit_learn",
    name: "Scikit-learn",
    domain: "ai_data_science",
    targetLanguages: ["Python"],
    tokens: ["sklearn", "from sklearn", "train_test_split", "standardscaler"],
  },
  {
    id: "opencv",
    name: "OpenCV",
    domain: "ai_data_science",
    targetLanguages: ["Python", "C++"],
    tokens: ["cv2", "import cv2", "cv2.imread", "cv2.imshow"],
  },
  {
    id: "pandas",
    name: "Pandas",
    domain: "ai_data_science",
    targetLanguages: ["Python"],
    tokens: ["pandas", "import pandas as pd", "pd.dataframe", "pd.read_csv"],
  },
  {
    id: "numpy",
    name: "NumPy",
    domain: "ai_data_science",
    targetLanguages: ["Python"],
    tokens: ["numpy", "import numpy as np", "np.array", "np.zeros"],
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    domain: "ai_data_science",
    targetLanguages: ["Python"],
    tokens: ["transformers", "automodelforcausallm", "autotokenizer", "pipeline("],
  },

  // Database & DevOps
  {
    id: "docker",
    name: "Docker",
    domain: "devops_cloud",
    targetLanguages: ["Bash", "PowerShell"],
    tokens: ["dockerfile", "docker-compose.yml", "docker build", "docker run"],
  },
  {
    id: "kubernetes",
    name: "Kubernetes",
    domain: "devops_cloud",
    targetLanguages: ["YAML", "Bash"],
    tokens: ["kubectl", "k8s", "kind: deployment", "apiversion: apps/v1"],
  },
  {
    id: "git",
    name: "Git",
    domain: "devops_cloud",
    targetLanguages: ["Bash", "PowerShell"],
    tokens: ["git commit", "git push", "git status", ".gitignore", "git diff"],
  },
  {
    id: "postgresql",
    name: "PostgreSQL",
    domain: "database_development",
    targetLanguages: ["SQL"],
    tokens: ["postgres", "postgresql", "psql", "pg_stat_activity"],
  },
  {
    id: "mysql",
    name: "MySQL",
    domain: "database_development",
    targetLanguages: ["SQL"],
    tokens: ["mysql", "mysqldump", "information_schema"],
  },
  {
    id: "mongodb",
    name: "MongoDB",
    domain: "database_development",
    targetLanguages: ["JavaScript", "Python"],
    tokens: ["mongodb", "mongoose", "mongoclient", "findone", "collection"],
  },
  {
    id: "sqlite",
    name: "SQLite",
    domain: "database_development",
    targetLanguages: ["SQL", "Python", "Dart"],
    tokens: ["sqlite", "sqlite3", "dev.db", ".sqlite"],
  },
  {
    id: "keras",
    name: "Keras",
    domain: "ai_data_science",
    targetLanguages: ["Python"],
    tokens: ["keras", "from tensorflow import keras", "keras.models", "keras.layers"],
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    domain: "web_development",
    targetLanguages: ["HTML", "CSS", "TypeScript", "JavaScript"],
    tokens: ["tailwind", "tailwindcss", "@tailwind", "tailwind.config.js"],
  },
  {
    id: "graphql",
    name: "GraphQL",
    domain: "web_development",
    targetLanguages: ["TypeScript", "JavaScript", "Python"],
    tokens: ["graphql", "query {", "mutation {", "@apollo/client", "type query"],
  },
  {
    id: "redis",
    name: "Redis",
    domain: "database_development",
    targetLanguages: ["Python", "JavaScript", "Go"],
    tokens: ["redis", "redis-cli", "createclient", "redis.set", "redis.get"],
  },
  {
    id: "prisma",
    name: "Prisma",
    domain: "database_development",
    targetLanguages: ["TypeScript", "JavaScript"],
    tokens: ["prisma", "prismaclient", "schema.prisma", "npx prisma"],
  },
  {
    id: "bootstrap",
    name: "Bootstrap",
    domain: "web_development",
    targetLanguages: ["HTML", "CSS", "JavaScript"],
    tokens: ["bootstrap", "bootstrap.min.css", "container-fluid", "btn btn-primary"],
  },
];

// =============================================================================
// CLASSIFICATION & MATCHING LOGIC
// =============================================================================

export interface ClassifierInput {
  tokens: string[];
  trackLabel?: string;
  displaySurface?: string;
  context?: FrameAnalysisContext;
  activeFile?: string | null;
}

/**
 * Classifies the active workspace across decoupled dimensions:
 * Application, Language, Framework, Domain, and Epistemic Confidence.
 */
export function classifyWorkspaceEnvironment(input: ClassifierInput): UniversalRecognitionResult {
  const normalizedTokens = input.tokens.map((t) => t.toLowerCase().trim());
  const context = input.context || { width: 1280, height: 720 };
  const textJoined = normalizedTokens.join(" ");

  // 1. Match Application
  let bestApp: ApplicationProfile = APPLICATION_REGISTRY.find((a) => a.id === "android_studio")!;
  let bestAppScore = 0.05;
  const appScores: Record<string, number> = {};
  const evidenceSources: string[] = [];
  const trackLabelLower = (input.trackLabel || "").toLowerCase();

  // MediaStreamTrack.label handling:
  // When sharing the entire desktop/screen, trackLabel reports the monitor name (e.g. "Entire screen", "screen:0:0")
  // and does NOT represent the foreground active window. We ignore generic display labels.
  const isGenericDisplayLabel =
    !trackLabelLower ||
    trackLabelLower.includes("entire screen") ||
    trackLabelLower.includes("screen:") ||
    trackLabelLower.includes("screen 1") ||
    trackLabelLower.includes("screen 2") ||
    trackLabelLower.includes("monitor") ||
    trackLabelLower.includes("display");

  for (const app of APPLICATION_REGISTRY) {
    if (app.id === "unknown_ide") continue;
    let score = 0;

    // Check exclusion tokens: if excluded, skip or zero out
    if (app.exclusionTokens) {
      const hasExcludedToken = app.exclusionTokens.some((ex) =>
        textJoined.includes(ex.toLowerCase()) || trackLabelLower.includes(ex.toLowerCase())
      );
      if (hasExcludedToken) {
        appScores[app.id] = 0;
        continue;
      }
    }

    if (!isGenericDisplayLabel && trackLabelLower) {
      if (trackLabelLower.includes(app.displayName.toLowerCase())) {
        score += 0.45;
        evidenceSources.push(`Window title matches: '${app.displayName}'`);
      } else {
        for (const token of app.tokens) {
          if (trackLabelLower.includes(token.toLowerCase())) {
            score += 0.35;
            evidenceSources.push(`Window title token: '${token}'`);
            break;
          }
        }
      }
    }

    // Token matching
    let tokenMatches = 0;
    for (const token of app.tokens) {
      if (textJoined.includes(token.toLowerCase())) {
        tokenMatches++;
        evidenceSources.push(`Token: '${token}'`);
      }
    }

    if (tokenMatches > 0) {
      score += Math.min(0.85, 0.45 + (tokenMatches - 1) * 0.20);
    }

    // Geometry & Color bonus
    if (app.geometryCheck) {
      const geomBonus = app.geometryCheck(context);
      if (geomBonus > 0) {
        score += geomBonus;
        evidenceSources.push(`Geometry bonus for ${app.displayName}: +${(geomBonus * 100).toFixed(0)}%`);
      }
    }

    appScores[app.id] = Math.min(0.99, score);
    if (score > bestAppScore) {
      bestAppScore = score;
      bestApp = app;
    }
  }

  // Check ambiguity margin: if top candidates are tied or within 0.03 without direct title evidence, mark ambiguous
  const sortedCandidates = Object.entries(appScores)
    .map(([id, s]) => ({ id, score: s, app: APPLICATION_REGISTRY.find((a) => a.id === id)! }))
    .filter((c) => c.score >= 0.65)
    .sort((a, b) => b.score - a.score);

  let isAmbiguous = false;
  if (sortedCandidates.length >= 2) {
    const diff = sortedCandidates[0].score - sortedCandidates[1].score;
    const hasDefinitiveTitle = trackLabelLower && trackLabelLower.includes(sortedCandidates[0].app.displayName.toLowerCase());
    if (diff < 0.03 && !hasDefinitiveTitle) {
      isAmbiguous = true;
    }
  }

  const isRecognized = bestAppScore >= 0.65 && !isAmbiguous;
  const detectedAppName: IDEName = isRecognized ? bestApp.displayName : "Unknown IDE";
  const detectedAppId = isRecognized ? bestApp.id : "unknown";
  const finalConfidence = isRecognized ? Math.max(0.65, Math.min(0.99, Number(bestAppScore.toFixed(2)))) : 0.05;

  const isDirectlyObserved =
    isRecognized &&
    ((!isGenericDisplayLabel && trackLabelLower && trackLabelLower.includes(bestApp.displayName.toLowerCase())) ||
      evidenceSources.some((e) => e.includes("Geometry bonus")) ||
      bestAppScore >= 0.80);

  const appEpistemic: EpistemicStatus = isRecognized
    ? isDirectlyObserved
      ? "directly_observed"
      : "inferred"
    : "unknown";

  // 2. Match Programming Languages independently
  const detectedLanguages: string[] = [];
  const fileExt = input.activeFile ? input.activeFile.slice(input.activeFile.lastIndexOf(".")) : "";

  for (const lang of LANGUAGE_REGISTRY) {
    let matched = false;

    // Direct file extension match is definitive
    if (fileExt && lang.extensions.includes(fileExt.toLowerCase())) {
      detectedLanguages.push(lang.name);
      matched = true;
    }

    // Syntax token match
    if (!matched) {
      const syntaxMatches = lang.syntaxTokens.filter((st) => textJoined.includes(st.toLowerCase()));
      if (syntaxMatches.length >= 2) {
        detectedLanguages.push(lang.name);
      }
    }
  }

  // 3. Match Frameworks independently
  const detectedFrameworks: string[] = [];
  let detectedDomain: DevelopmentDomain = bestApp.defaultDomain;

  for (const fw of FRAMEWORK_REGISTRY) {
    const fwTokenMatches = fw.tokens.filter((t) => textJoined.includes(t.toLowerCase()));
    if (fwTokenMatches.length >= 1) {
      detectedFrameworks.push(fw.name);
      detectedDomain = fw.domain;
      evidenceSources.push(`Framework token: '${fwTokenMatches[0]}'`);
    }
  }

  // Fallback domain if unrecognized
  if (!isRecognized && detectedFrameworks.length === 0) {
    detectedDomain = "general_programming";
  }

  return {
    applicationId: detectedAppId,
    applicationName: detectedAppName,
    programmingLanguages: detectedLanguages,
    frameworks: detectedFrameworks,
    developmentDomain: detectedDomain,
    currentActivity: null,
    visibleProjectName: null,
    visibleActiveFile: input.activeFile || null,
    confidence: finalConfidence,
    evidenceSources,
    epistemicStatus: {
      application: appEpistemic,
      programmingLanguage: detectedLanguages.length > 0 ? "directly_observed" : "unknown",
      framework: detectedFrameworks.length > 0 ? "directly_observed" : "unknown",
      activeFile: input.activeFile ? "directly_observed" : "unknown",
      activity: "unknown",
    },
    timestamp: Date.now(),
    generationId: `gen-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    scores: appScores,
  };
}
