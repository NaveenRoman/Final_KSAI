/**
 * Codexa AI — Screen Mentor Phase 2.5 Stage E: TEACH Mode Pedagogical Tutor
 * Provides interactive step-by-step guidance, follow-up comprehension verification,
 * multilingual explanations (EN, TE, HI), and screen-based milestone confirmation.
 */

import { DevelopmentDomain, TeachSession, TeachStep } from './types';

export class TeachTutor {
  public static createTeachSession(
    topic: string,
    domain: DevelopmentDomain,
    language: 'en' | 'te' | 'hi' = 'en',
    targetApplication: string = 'Universal IDE',
    contextualDetail?: string
  ): TeachSession {
    const sessionId = `teach-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const steps = this.generateSteps(topic, domain, language, contextualDetail);

    const question = this.generateComprehensionQuestion(topic, domain, language);

    return {
      id: sessionId,
      topic,
      domain,
      language,
      targetApplication,
      steps,
      activeStepIndex: 0,
      isCompleted: false,
      comprehensionQuestion: question
    };
  }

  private static generateSteps(
    topic: string,
    domain: DevelopmentDomain,
    lang: 'en' | 'te' | 'hi',
    context?: string
  ): TeachStep[] {
    const isTe = lang === 'te';
    const isHi = lang === 'hi';

    if (domain === 'mobile') {
      return [
        {
          stepIndex: 0,
          title: isTe ? '1. సమస్య మూలాన్ని పరిశీలించండి' : isHi ? '1. समस्या के मूल कारण का निरीक्षण करें' : '1. Inspect the Root Cause',
          instruction: isTe
            ? 'టెర్మినల్ లేదా Logcat లో విడ్జెట్ ఓవర్‌ఫ్లో లేదా డిపెండెన్సీ కాన్‌ఫ్లిక్ట్ ఎక్కడ ఉందో చూడండి.'
            : isHi
            ? 'टर्मिनल या लॉगकैट में देखें कि विजेट ओवरफ्लो या निर्भरता संघर्ष कहाँ हुआ है।'
            : 'Inspect the stack trace in Logcat or terminal to identify the overflowing widget or missing dependency.',
          codeSnippet: context?.includes('RenderFlex') ? '// Wrap the child inside an Expanded or SingleChildScrollView' : undefined,
          verificationCheckpoint: 'RenderFlex or build logs reviewed',
          status: 'active'
        },
        {
          stepIndex: 1,
          title: isTe ? '2. లేఅవుట్ పరిష్కారం వర్తింపజేయండి' : isHi ? '2. लेआउट समाधान लागू करें' : '2. Apply the Structural Fix',
          instruction: isTe
            ? 'విడ్జెట్ చుట్టూ Expanded లేదా Flexible ని చేర్చండి.'
            : isHi
            ? 'विजेट को Expanded या Flexible से घेरें।'
            : 'Wrap the child widget in an Expanded or Flexible widget with proper constraints.',
          codeSnippet: 'Expanded(\n  child: SingleChildScrollView(\n    child: childWidget,\n  ),\n)',
          verificationCheckpoint: 'Expanded(',
          status: 'pending'
        },
        {
          stepIndex: 2,
          title: isTe ? '3. హాట్ రీలోడ్ చేసి ధృవీకరించండి' : isHi ? '3. हॉट रीलोड करें और सत्यापित करें' : '3. Hot Reload & Verify',
          instruction: isTe
            ? 'మార్పులను సేవ్ చేసి Flutter Hot Reload (r) ను నొక్కండి.'
            : isHi
            ? 'परिवर्तन सहेजें और Flutter Hot Reload (r) दबाएं।'
            : 'Save your file and trigger Hot Reload (press r in terminal) to verify that yellow-and-black stripes disappear.',
          verificationCheckpoint: 'Hot reload completed',
          status: 'pending'
        }
      ];
    }

    if (domain === 'web') {
      return [
        {
          stepIndex: 0,
          title: isTe ? '1. కంపైలర్ లోపాన్ని గుర్తించండి' : isHi ? '1. कंपाइलर त्रुटि पहचानें' : '1. Identify the TypeScript / React Error',
          instruction: isTe
            ? 'ఎడిటర్‌లో ఎరుపు అండర్‌లైన్ లేదా టైప్ మిస్‌మ్యాచ్ ఉన్న ఫైల్‌ను తెరవండి.'
            : isHi
            ? 'एडिटर में लाल अंडरलाइन या टाइप बेमेल वाली फाइल खोलें।'
            : 'Open the affected file and locate the red squiggly line indicating the type or syntax error.',
          verificationCheckpoint: 'File opened in editor',
          status: 'active'
        },
        {
          stepIndex: 1,
          title: isTe ? '2. టైప్ నిర్వచనాన్ని సరిచేయండి' : isHi ? '2. टाइप परिभाषा ठीक करें' : '2. Refine the Interface or Props',
          instruction: isTe
            ? 'అవసరమైన ప్రాపర్టీ లేదా ఆప్షనల్ చైనింగ్ (?.) ఉపయోగించి టైప్ సరిచేయండి.'
            : isHi
            ? 'आवश्यक गुण या वैकल्पिक चेनिंग (?.) जोड़कर प्रकार परिभाषा को सही करें।'
            : 'Add missing properties to interface or use optional chaining (?.) for potentially nullable objects.',
          codeSnippet: 'interface ComponentProps {\n  title: string;\n  items?: string[];\n}',
          verificationCheckpoint: 'interface',
          status: 'pending'
        },
        {
          stepIndex: 2,
          title: isTe ? '3. బ్రౌజర్‌లో సరిచూడండి' : isHi ? '3. ब्राउज़र में जांचें' : '3. Test in Browser',
          instruction: isTe
            ? 'బ్రౌజర్‌ను రిఫ్రెష్ చేసి కన్సోల్ లోపాలేవీ లేవని నిర్ధారించుకోండి.'
            : isHi
            ? 'ब्राउज़र को रीफ़्रेश करें और सुनिश्चित करें कि कोई कंसोल त्रुटि शेष नहीं है।'
            : 'Refresh the browser and ensure Next.js dev server builds without errors.',
          verificationCheckpoint: 'Compiled successfully',
          status: 'pending'
        }
      ];
    }

    // Universal default 3-step guide
    return [
      {
        stepIndex: 0,
        title: isTe ? '1. విశ్లేషణ' : isHi ? '1. विश्लेषण' : '1. Analysis',
        instruction: isTe
          ? `${topic} సమస్యను అర్థం చేసుకోవడానికి సంబంధిత ఫైల్ లేదా లాగ్స్ తెరవండి.`
          : isHi
          ? `${topic} समस्या को समझने के लिए संबंधित फ़ाइल या लॉग खोलें।`
          : `Review the error message or requirement for ${topic}.`,
        verificationCheckpoint: 'Observed context',
        status: 'active'
      },
      {
        stepIndex: 1,
        title: isTe ? '2. పరిష్కారం అమలు' : isHi ? '2. समाधान लागू करना' : '2. Implementation',
        instruction: isTe
          ? 'సూచించిన కోడ్ మార్పులను వర్తింపజేయండి.'
          : isHi
          ? 'सुझाए गए कोड परिवर्तनों को लागू करें।'
          : 'Apply the suggested logic or configuration fix.',
        verificationCheckpoint: 'Code updated',
        status: 'pending'
      },
      {
        stepIndex: 2,
        title: isTe ? '3. ఫలితాన్ని ధృవీకరించండి' : isHi ? '3. परिणाम का सत्यापन' : '3. Verification',
        instruction: isTe
          ? 'కమాండ్ మళ్లీ రన్ చేసి బిల్డ్ విజయవంతమైందో లేదో చూడండి.'
          : isHi
          ? 'कमांड फिर से चलाएं और जांचें कि बिल्ड सफल हुआ है या नहीं।'
          : 'Re-run the build or test suite to ensure clean completion.',
        verificationCheckpoint: 'BUILD SUCCESSFUL or 0 errors',
        status: 'pending'
      }
    ];
  }

  private static generateComprehensionQuestion(
    topic: string,
    domain: DevelopmentDomain,
    lang: 'en' | 'te' | 'hi'
  ) {
    if (domain === 'mobile') {
      return {
        question:
          lang === 'te'
            ? 'Flutter లో RenderFlex overflow నివారించడానికి ఏ విడ్జెట్ అత్యంత అనుకూలమైనది?'
            : lang === 'hi'
            ? 'फ़्लटर में RenderFlex overflow से बचने के लिए कौन सा विजेट सबसे उपयुक्त है?'
            : 'Which widget is best suited to prevent RenderFlex overflow in a Column or Row?',
        options: ['Expanded or SingleChildScrollView', 'Container with fixed height', 'Opacity', 'Center'],
        correctIndex: 0,
        explanation: 'Expanded dynamically sizes the child within remaining space, while SingleChildScrollView allows scrolling.'
      };
    }
    return {
      question:
        lang === 'te'
          ? 'సాఫ్ట్‌వేర్ అభివృద్ధిలో దోషం పరిష్కారమైనట్లు ఎప్పుడు భావించాలి?'
          : lang === 'hi'
          ? 'सॉफ्टवेयर विकास में त्रुटि को कब हल माना जाना चाहिए?'
          : 'When should an error be considered genuinely resolved?',
      options: [
        'When corroborating evidence (clean build, 0 errors) is verified',
        'Immediately when the terminal window is closed',
        'When the student navigates away',
        'Automatically after 5 seconds'
      ],
      correctIndex: 0,
      explanation: 'Disappearing does not equal resolved; corroborating build or execution evidence is required.'
    };
  }

  public static verifyStepCompletion(session: TeachSession, visibleScreenContent: string): boolean {
    if (session.isCompleted) return true;
    const currentStep = session.steps[session.activeStepIndex];
    if (!currentStep) return true;

    const checkpoint = currentStep.verificationCheckpoint.toLowerCase();
    const content = visibleScreenContent.toLowerCase();

    if (content.includes(checkpoint)) {
      currentStep.status = 'completed';
      session.activeStepIndex += 1;
      if (session.activeStepIndex < session.steps.length) {
        session.steps[session.activeStepIndex].status = 'active';
      } else {
        session.isCompleted = true;
      }
      return true;
    }
    return false;
  }
}
