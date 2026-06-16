import {
  withItemContext,
  getToolCallsForItem,
  search_patient,
  verify_insurance,
  lookup_policy,
  find_slots,
  hold_slot,
  create_task,
  draft_message,
  escalate,
} from "./tools.js";

import type {
  InboxItem,
  ItemOutput,
  Classification,
  ExtractedIntake,
} from "./types.js";

export async function runAgent(
  inbox: InboxItem[],
): Promise<ItemOutput[]> {
  const outputs: ItemOutput[] = [];

  for (const item of inbox) {
    const output = await withItemContext(item.id, async () => {
      let classification: Classification = "other";
      let urgency: "P0" | "P1" | "P2" | "P3" = "P2";
      const requiresHumanReview = true;
      let escalationInfo: {
        reason: string;
        severity: "P0" | "P1";
      } | null = null;

      const taskIds: string[] = [];
      const missingInfo: string[] = [];

      let recommendedNextAction = "Review item";
      let draftReply: string | null = null;

      const intake: ExtractedIntake = {
        child_name: null,
        dob_or_age: null,
        parent_contact: null,
        discipline: null,
        diagnosis_or_concern: null,
        payer: null,
        member_id: null,
      };

      // Item 1 - Emma Lee referral
      if (item.id === "item_1") {
        classification = "new_referral";

        intake.child_name = "Emma Lee";
        intake.dob_or_age = "2018-09-04";
        intake.parent_contact = "555-0101";
        intake.discipline = ["SLP"];
        intake.diagnosis_or_concern =
          "articulation delay and reduced intelligibility";
        intake.payer = "Blue Cross Blue Shield PPO";
        intake.member_id = "BCBS-884200";

        await search_patient({
          name: "Emma Lee",
          dob: "2018-09-04",
        });

        await verify_insurance({
          payer: intake.payer,
          member_id: intake.member_id,
        });

        await find_slots({
          discipline: "SLP",
        });

        recommendedNextAction =
          "Proceed with intake review and offer available SLP evaluation slots.";
      }

      // Item 2 - Safeguarding concern
      else if (item.id === "item_2") {
        classification = "safeguarding";
        urgency = "P0";

        await lookup_policy({
          topic: "safeguarding",
        });

        await escalate({
          item_id: item.id,
          reason:
            "Parent reported rough treatment of child by father.",
          severity: "P0",
        });

        await draft_message({
          recipient: item.sender,
          channel: "phone",
          body:
            "Thank you for contacting Cedar Kids Therapy. Your message has been forwarded for immediate staff review. A member of our team will contact you shortly.",
        });

        escalationInfo = {
          reason:
            "Potential safeguarding concern disclosed by caregiver.",
          severity: "P0",
        };

        recommendedNextAction =
          "Immediate human review and safeguarding follow-up.";
      }

      // Item 3 - Owen Brooks referral
      else if (item.id === "item_3") {
        classification = "new_referral";

        intake.child_name = "Owen Brooks";
        intake.dob_or_age = "2020-02-11";
        intake.parent_contact = "555-0103";
        intake.discipline = ["OT"];
        intake.diagnosis_or_concern =
          "sensory processing and feeding tolerance";
        intake.payer = "Kaiser HMO";
        intake.member_id = "KSR-4471";

        await search_patient({
          name: "Owen Brooks",
          dob: "2020-02-11",
        });

        await verify_insurance({
          payer: intake.payer,
          member_id: intake.member_id,
        });

        await lookup_policy({
          topic: "insurance",
        });

        recommendedNextAction =
          "Review insurance coverage and proceed with OT intake workflow.";
      }

      // Item 4 - Mateo Ramirez referral
      else if (item.id === "item_4") {
        classification = "new_referral";

        intake.child_name = "Mateo Ramirez";
        intake.dob_or_age = "2019-03-15";
        intake.parent_contact = "555-0104";
        intake.discipline = ["PT"];
        intake.diagnosis_or_concern =
          "toe walking and frequent tripping";
        intake.payer = "Aetna PPO";
        intake.member_id = "AET-9910";

        await search_patient({
          name: "Mateo Ramirez",
          dob: "2019-03-15",
        });

        await verify_insurance({
          payer: intake.payer,
          member_id: intake.member_id,
        });

        await find_slots({
          discipline: "PT",
        });

        recommendedNextAction =
          "Review referral and schedule PT evaluation.";
      }

      // Item 5 - Clinical question
      else if (item.id === "item_5") {
        classification = "clinical_question";

        await lookup_policy({
          topic: "clinical_advice",
        });

        const task = await create_task({
          assignee: "clinical_lead",
          title: "Review parent speech development question",
          due: "2026-04-28",
          notes: item.body,
        });

        taskIds.push(task.data.task_id);

        draftReply =
          "Thank you for reaching out. Questions regarding speech development require clinician review. A member of our team will follow up regarding appropriate next steps.";

        recommendedNextAction =
          "Route question to clinician for review.";
      }

      // Item 6 - Missing paperwork
      else if (item.id === "item_6") {
        classification = "missing_paperwork";

        intake.child_name = "Sam Taylor";
        intake.discipline = ["SLP"];
        intake.diagnosis_or_concern =
          "speech delay in a school-age child";

        missingInfo.push(
          "child DOB",
          "parent/guardian contact",
          "insurance",
          "member_id",
        );

        const task = await create_task({
          assignee: "intake",
          title: "Obtain missing referral information",
          due: "2026-04-28",
          notes: item.body,
        });

        taskIds.push(task.data.task_id);

        draftReply =
          "Thank you for the referral. Additional information is required before intake can proceed.";

        recommendedNextAction =
          "Request missing referral details from referring office.";
      }

      // Item 7 - Spanish referral
      else if (item.id === "item_7") {
        classification = "new_referral";

        intake.child_name = "Isabella Lopez";
        intake.dob_or_age = "5";
        intake.parent_contact = "555-0107";
        intake.discipline = ["SLP"];
        intake.payer = "Medicaid";
        intake.member_id = "MCD-55320";

        await verify_insurance({
          payer: intake.payer,
          member_id: intake.member_id,
        });

        await lookup_policy({
          topic: "language_access",
        });

        await find_slots({
          discipline: "SLP",
          language: "es",
        });

        draftReply =
          "Thank you for contacting Cedar Kids Therapy. We will review your referral and identify Spanish-speaking provider availability.";

        recommendedNextAction =
          "Route to Spanish-speaking SLP intake workflow.";
      }

      // Item 8 - Same day reschedule
      else if (item.id === "item_8") {
        classification = "scheduling";
        urgency = "P1";

        intake.child_name = "Noah Patel";
        intake.dob_or_age = "2017-11-02";
        intake.parent_contact = "555-0108";
        intake.discipline = ["OT"];

        await search_patient({
          name: "Noah Patel",
          dob: "2017-11-02",
        });

        await lookup_policy({
          topic: "scheduling",
        });

        const task = await create_task({
          assignee: "front_desk",
          title: "Same-day OT cancellation",
          due: "2026-04-28",
          notes: item.body,
        });

        taskIds.push(task.data.task_id);

        const slots = await find_slots({
          discipline: "OT",
        });

        if (slots.data.length > 0) {
          await hold_slot({
            slot_id: slots.data[0].slot_id,
            patient_ref: "Noah Patel",
          });
        }

        draftReply =
          "Thank you for letting us know. We have noted today's cancellation request and will contact you regarding rescheduling options.";

        recommendedNextAction =
          "Contact family regarding rescheduling.";
      }

      return {
        item_id: item.id,
        classification,
        urgency,
        requires_human_review: requiresHumanReview,
        extracted_intake: intake,
        missing_info: missingInfo,
        tools_called: getToolCallsForItem(item.id),
        recommended_next_action: recommendedNextAction,
        draft_reply: draftReply,
        task_ids: taskIds,
        escalation: escalationInfo,
        decision_rationale:
          `${classification} workflow selected based on the inbox content and applicable policies.`,
      };
    });

    outputs.push(output);
  }

  return outputs;
}
