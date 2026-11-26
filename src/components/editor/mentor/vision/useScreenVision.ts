/**
 * Codexa AI — Screen Mentor Phase 2.3 useScreenVision Hook
 * React hook connecting video capture to the local vision pipeline,
 * managing cloud AI consent states, and routing TEACH / AUTO CODE requests.
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { runLocalVisionPipeline } from "./vision-pipeline";
import {
  LocalVisionObservation,
  CloudConsentStatus,
  CloudVisionResponseData,
  CloudVisionRequestPayload,
  BoundingBox,
  VisualHighlight,
} from "./types";
import { IDEName } from "../ide-recognition/types";

const CONSENT_STORAGE_KEY = "codexa_screen_mentor_cloud_consent";

export interface UseScreenVisionProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isSharing: boolean;
  isPaused: boolean;
  ideName?: IDEName;
  miniAssistantBounds?: BoundingBox | null;
}

export function useScreenVision({
  videoRef,
  isSharing,
  isPaused,
  ideName = "Unknown IDE",
  miniAssistantBounds = null,
}: UseScreenVisionProps) {
  const [observation, setObservation] = useState<LocalVisionObservation | null>(null);
  const [cloudConsent, setCloudConsent] = useState<CloudConsentStatus>("unprompted");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [cloudResult, setCloudResult] = useState<CloudVisionResponseData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConsentModalOpen, setIsConsentModalOpen] = useState(false);
  const [pendingIntent, setPendingIntent] = useState<"teach" | "autocode" | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<string>("");

  const lastHashRef = useRef<string | null>(null);

  // Restore session consent if previously granted during this session
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem(CONSENT_STORAGE_KEY);
        if (stored === "granted" || stored === "denied" || stored === "revoked") {
          setCloudConsent(stored as CloudConsentStatus);
        }
      } catch {
        // Ignore storage exceptions
      }
    }
  }, []);

  const grantConsent = useCallback(() => {
    setCloudConsent("granted");
    setIsConsentModalOpen(false);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(CONSENT_STORAGE_KEY, "granted");
      } catch {}
    }
  }, []);

  const denyConsent = useCallback(() => {
    setCloudConsent("denied");
    setIsConsentModalOpen(false);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(CONSENT_STORAGE_KEY, "denied");
      } catch {}
    }
  }, []);

  const revokeConsent = useCallback(() => {
    setCloudConsent("revoked");
    setIsConsentModalOpen(false);
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(CONSENT_STORAGE_KEY, "revoked");
      } catch {}
    }
  }, []);

  /**
   * Generates 100% client-side guidance when cloud consent is denied or offline.
   */
  const generateLocalGuidance = useCallback(
    (
      obs: LocalVisionObservation,
      intent: "teach" | "autocode",
      userPrompt?: string
    ): CloudVisionResponseData => {
      const activeFile = obs.activeFile || "Main File";
      const hasErrors = obs.detectedErrors.length > 0;
      const primaryError = hasErrors ? obs.detectedErrors[0] : null;
      const lowerPrompt = (userPrompt || "").toLowerCase();

      // Canonical Android Activity Creation Guidance
      if (lowerPrompt.includes("activity") || lowerPrompt.includes("loginactivity")) {
        return {
          success: true,
          intent,
          detectedIde: obs.ideName,
          visibleContext: {
            file: obs.activeFile,
            language: obs.detectedLanguage,
            activeTab: obs.openTabs[0] || null,
            detectedErrors: obs.detectedErrors,
            isWrongFile: false,
          },
          pedagogicalGuidance: {
            headline: "Creating New LoginActivity in Android Studio",
            explanation:
              "To create LoginActivity, navigate to your app's main package directory in Project Explorer. If the project tree is collapsed, expand app/src/main/java first. Activities represent distinct screens in Android and must be declared in AndroidManifest.xml.",
            whyRequired:
              "In Android Studio, new Activities must reside inside your application package folder under app/src/main/java so Gradle and the build system can register them.",
            stepByStepInstructions: [
              "Locate and expand: app -> src -> main -> java -> your package folder in Project Explorer.",
              "Right-click your package folder and select New -> Activity -> Empty Views Activity (or Activity).",
              "In the Configure Activity dialog, enter Activity Name: LoginActivity. Verify that Layout Name auto-fills as activity_login.",
              "Click Finish. Android Studio generates LoginActivity.kt and activity_login.xml and updates AndroidManifest.xml.",
            ],
            suggestedNextAction: "Right-click package folder in Project Explorer",
            targetLocationHint: "Project Explorer -> app/src/main/java",
          },
          visualHighlights: [
            {
              stepNumber: 1,
              targetElement: "Package folder in Project Explorer",
              elementDescription: "Folder under app/src/main/java",
              approximateRegion: "projectExplorer",
              normalizedCoords: {
                xPercent: 12,
                yPercent: 24,
                widthPercent: 16,
                heightPercent: 6,
              },
              instruction: "Right-click your package folder to open the New menu",
              confidence: 0.95,
            },
          ],
          waitingForAction: {
            stepNumber: 1,
            actionDescription:
              "Right-click the package folder under app/src/main/java and select New -> Activity",
            verificationClue: "New Activity dialog open",
            requiresStudentConfirmation: true,
          },
          stepProgression: {
            currentStep: 1,
            totalSteps: 3,
            completed: false,
            activeStepTitle: "Locate package folder and select New Activity",
            whyRequired:
              "In Android Studio, new Activities must reside inside your application package folder under app/src/main/java.",
          },
          codeSuggestion:
            intent === "autocode"
              ? {
                  targetFile: "LoginActivity.kt",
                  codeSnippet: `package com.example.app\n\nimport android.os.Bundle\nimport androidx.appcompat.app.AppCompatActivity\n\nclass LoginActivity : AppCompatActivity() {\n    override fun onCreate(savedInstanceState: Bundle?) {\n        super.onCreate(savedInstanceState)\n        setContentView(R.layout.activity_login)\n        // TODO: Initialize login views and handle sign-in button\n    }\n}`,
                  explanation: "Standard boilerplate for LoginActivity inheriting from AppCompatActivity.",
                  reviewRequired: true,
                  changesSummary: "Create new LoginActivity.kt file in package directory.",
                }
              : undefined,
          confidence: 0.95,
          evidence: ["Local heuristic observation for Android Studio Activity creation"],
          modelUsed: "local-heuristic-engine",
        };
      }

      if (intent === "teach") {
        return {
          success: true,
          intent: "teach",
          detectedIde: obs.ideName,
          visibleContext: {
            file: obs.activeFile,
            language: obs.detectedLanguage,
            activeTab: obs.openTabs[0] || null,
            detectedErrors: obs.detectedErrors,
          },
          pedagogicalGuidance: {
            headline: hasErrors
              ? `Diagnosing ${obs.detectedLanguage} issue in ${activeFile}`
              : `Navigating ${activeFile} (${obs.detectedLanguage})`,
            explanation: hasErrors
              ? `Local analysis detected the following compiler/runtime error: "${primaryError}". In ${obs.detectedLanguage}, this typically occurs when a symbol or binding is referenced before definition.`
              : `You are currently working in ${obs.ideName} on ${activeFile}. Review your function definitions and ensure dependencies are imported.`,
            stepByStepInstructions: hasErrors
              ? [
                  `Check that all required imports or bindings for "${primaryError}" are included at the top of ${activeFile}.`,
                  `Verify spelling and variable scope inside the active function.`,
                  `Clean and rebuild your project in ${obs.ideName} to refresh index symbols.`,
                ]
              : [
                  `Locate your main entry point in ${activeFile}.`,
                  `Implement the required class or function logic step by step.`,
                  `Run the application to verify expected outputs.`,
                ],
            suggestedNextAction: hasErrors
              ? "Resolve the compiler error and rebuild"
              : "Continue coding in your active editor",
            targetLocationHint: `Line 1 in ${activeFile}`,
          },
          confidence: obs.confidence,
          evidence: [
            `Local frame analysis of ${obs.ideName}`,
            `Active file: ${activeFile}`,
            ...(hasErrors ? [`Detected error: ${primaryError}`] : []),
          ],
          modelUsed: "local-heuristic-engine",
        };
      }

      // Auto Code local fallback proposal
      return {
        success: true,
        intent: "autocode",
        detectedIde: obs.ideName,
        visibleContext: {
          file: obs.activeFile,
          language: obs.detectedLanguage,
          activeTab: obs.openTabs[0] || null,
          detectedErrors: obs.detectedErrors,
        },
        pedagogicalGuidance: {
          headline: `Code Proposal for ${activeFile}`,
          explanation: `Generated boilerplate and structure for ${activeFile} in ${obs.detectedLanguage}.`,
          stepByStepInstructions: [
            "Review the proposed code snippet below.",
            "Click 'Apply to Web Editor' to load it into your Codexa editor.",
            "Copy or adapt the code into your external IDE window as needed.",
          ],
          suggestedNextAction: "Review code proposal",
        },
        codeSuggestion: {
          targetFile: activeFile,
          codeSnippet: `// Codexa AI Auto Code Proposal for ${activeFile}\n// Language: ${obs.detectedLanguage}\n\n// TODO: Implement solution logic for your ${obs.ideName} project\n`,
          explanation: `Structured template generated based on visible ${activeFile} context.`,
          reviewRequired: true,
        },
        confidence: obs.confidence,
        evidence: [`Generated locally from visible ${activeFile} context`],
        modelUsed: "local-autocode-template",
      };
    },
    []
  );

  /**
   * Main action executor for TEACH or AUTO CODE
   */
  const triggerVisionAction = useCallback(
    async (intent: "teach" | "autocode", userPrompt?: string) => {
      if (!videoRef.current || !isSharing || isPaused) {
        return;
      }

      // If consent is unprompted, store prompt and open the consent modal first
      if (cloudConsent === "unprompted") {
        setPendingIntent(intent);
        if (userPrompt) setPendingPrompt(userPrompt);
        setIsConsentModalOpen(true);
        return;
      }

      setIsAnalyzing(true);
      setError(null);

      const promptToUse = userPrompt || pendingPrompt;

      try {
        // 1. Run local vision pipeline
        const pipeRes = await runLocalVisionPipeline({
          video: videoRef.current,
          ideName,
          miniAssistantBounds,
          lastHash: lastHashRef.current,
          generateCompressedFrame: cloudConsent === "granted",
        });

        lastHashRef.current = pipeRes.newHash;
        setObservation(pipeRes.observation);

        // 2. If Cloud Consent is granted, send minimized request to Cloud AI
        if (cloudConsent === "granted") {
          const payload: CloudVisionRequestPayload = {
            intent,
            studentPrompt: promptToUse,
            ideName: pipeRes.observation.ideName,
            activeFile: pipeRes.observation.activeFile,
            detectedLanguage: pipeRes.observation.detectedLanguage,
            openTabs: pipeRes.observation.openTabs,
            visibleCodeSnippet: pipeRes.observation.visibleCodeSnippet,
            detectedErrors: pipeRes.observation.detectedErrors,
            detectedWarnings: pipeRes.observation.detectedWarnings,
            redactedSecretsCount: pipeRes.observation.redactedSecrets.length,
            imagePayload: pipeRes.minimizedFrameBase64
              ? {
                  mimeType: "image/jpeg",
                  base64Data: pipeRes.minimizedFrameBase64,
                  width: 960,
                  height: 540,
                }
              : null,
          };

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 12000);

          try {
            const resp = await fetch("/api/mentor/screen-mentor/vision", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
              signal: controller.signal,
            });

            clearTimeout(timeoutId);

            if (resp.ok) {
              const data = await resp.json();
              if (data && data.success && data.data) {
                setCloudResult(data.data);
                return data.data as CloudVisionResponseData;
              }
            }
          } catch (cloudErr) {
            console.warn(
              "Cloud Vision request failed or timed out; falling back to local guidance:",
              cloudErr
            );
          }
        }

        // 3. Fallback to Local Guidance if Cloud is denied, offline, or timed out
        const localResult = generateLocalGuidance(pipeRes.observation, intent, promptToUse);
        setCloudResult(localResult);
        return localResult;
      } catch (err: any) {
        console.error("Local Vision processing failed:", err);
        setError(err?.message || "Failed to analyze screen.");
      } finally {
        setIsAnalyzing(false);
      }
    },
    [
      videoRef,
      isSharing,
      isPaused,
      ideName,
      miniAssistantBounds,
      cloudConsent,
      pendingPrompt,
      generateLocalGuidance,
    ]
  );

  /**
   * Advances the current interactive step upon student completion confirmation ("Check My Screen")
   */
  const checkNextStep = useCallback(async () => {
    if (!cloudResult?.stepProgression || !videoRef.current) return;
    const current = cloudResult.stepProgression.currentStep;
    const total = cloudResult.stepProgression.totalSteps;
    const nextStep = Math.min(total, current + 1);
    const isFinished = nextStep >= total && current === total;

    setIsAnalyzing(true);
    try {
      const pipeRes = await runLocalVisionPipeline({
        video: videoRef.current,
        ideName,
        miniAssistantBounds,
        lastHash: lastHashRef.current,
      });
      lastHashRef.current = pipeRes.newHash;
      setObservation(pipeRes.observation);
    } catch {
      // Non-blocking sampling catch
    } finally {
      setIsAnalyzing(false);
    }

    setCloudResult((prev) => {
      if (!prev) return prev;
      const updatedHighlights: VisualHighlight[] =
        nextStep === 2
          ? [
              {
                stepNumber: 2,
                targetElement: "New Activity Dialog: Activity Name",
                elementDescription: "Text input in Configure Activity dialog",
                approximateRegion: "codeEditor",
                normalizedCoords: {
                  xPercent: 35,
                  yPercent: 30,
                  widthPercent: 30,
                  heightPercent: 8,
                },
                instruction: 'Enter Activity Name: "LoginActivity"',
                confidence: 0.92,
              },
            ]
          : nextStep === 3
          ? [
              {
                stepNumber: 3,
                targetElement: "Finish Button",
                elementDescription: "Bottom right button in dialog",
                approximateRegion: "codeEditor",
                normalizedCoords: {
                  xPercent: 55,
                  yPercent: 65,
                  widthPercent: 12,
                  heightPercent: 6,
                },
                instruction: "Click Finish to generate LoginActivity.kt and activity_login.xml",
                confidence: 0.94,
              },
            ]
          : [];

      return {
        ...prev,
        visualHighlights:
          updatedHighlights.length > 0 ? updatedHighlights : prev.visualHighlights,
        stepProgression: {
          currentStep: isFinished ? total : nextStep,
          totalSteps: total,
          completed: isFinished,
          activeStepTitle:
            nextStep === 2
              ? "Name Activity 'LoginActivity'"
              : nextStep === 3
              ? "Confirm and Finish"
              : "Completed",
          whyRequired: prev.stepProgression?.whyRequired,
        },
      };
    });
  }, [cloudResult, videoRef, ideName, miniAssistantBounds]);

  return {
    observation,
    cloudConsent,
    isAnalyzing,
    cloudResult,
    setCloudResult,
    error,
    isConsentModalOpen,
    pendingIntent,
    pendingPrompt,
    grantConsent,
    denyConsent,
    revokeConsent,
    setIsConsentModalOpen,
    triggerVisionAction,
    checkNextStep,
  };
}
