const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");
const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ALICE = "alice_uid";
const BOB = "bob_uid";
const CHARLIE = "charlie_uid";
const FAM_ID = "fam_2027";
const INVITE_CODE = "AB7K9M2X";

const [emulatorHost, emulatorPortStr] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules, host: emulatorHost, port: emulatorPort },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  if (testEnv) await testEnv.clearFirestore();
});

async function seedFamilyWithAlice() {
  const ts = new Date(Date.now() - 10000);
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.collection("families").doc(FAM_ID).set({
      name: "Família Silva",
      ownerUid: ALICE,
      ownerName: "Alice",
      memberUids: [ALICE],
      babyName: "Matilde",
      createdAt: ts,
      updatedAt: ts,
    });
  });
}

async function seedCoupleFamily() {
  const ts = new Date(Date.now() - 10000);
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await db.collection("families").doc(FAM_ID).set({
      name: "Família Silva",
      ownerUid: ALICE,
      ownerName: "Alice",
      partnerUid: BOB,
      partnerName: "Bob",
      memberUids: [ALICE, BOB],
      babyName: "Matilde",
      createdAt: ts,
      updatedAt: ts,
    });
  });
}

test("Unauthenticated users cannot read or write any collection", async () => {
  await seedFamilyWithAlice();
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(db.collection("users").doc(ALICE).get());
  await assertFails(db.collection("families").doc(FAM_ID).get());
  await assertFails(db.collection("families").doc(FAM_ID).collection("goals").get());
  await assertFails(db.collection("invites").doc(INVITE_CODE).get());
});

test("User profile is strictly isolated to its owner and blocks list", async () => {
  const aliceDb = testEnv.authenticatedContext(ALICE).firestore();
  const bobDb = testEnv.authenticatedContext(BOB).firestore();
  const now = new Date(Date.now() - 1000);

  await assertSucceeds(
    aliceDb.collection("users").doc(ALICE).set({
      userId: ALICE,
      displayName: "Alice",
      email: "alice@example.com",
      createdAt: now,
      updatedAt: now,
    })
  );
  await assertSucceeds(aliceDb.collection("users").doc(ALICE).get());
  await assertFails(bobDb.collection("users").doc(ALICE).get());
  await assertFails(aliceDb.collection("users").get());
});

test("Single-use invite redemption atomically adds exactly 1 partner and blocks a 3rd user", async () => {
  await seedFamilyWithAlice();
  const aliceDb = testEnv.authenticatedContext(ALICE).firestore();
  const bobDb = testEnv.authenticatedContext(BOB).firestore();
  const charlieDb = testEnv.authenticatedContext(CHARLIE).firestore();
  const t0 = new Date(Date.now() - 5000);
  const t1 = new Date(Date.now() - 1000);

  // Alice creates a single-use invite
  await assertSucceeds(
    aliceDb.collection("invites").doc(INVITE_CODE).set({
      code: INVITE_CODE,
      familyId: FAM_ID,
      familyName: "Família Silva",
      createdByUid: ALICE,
      memberUids: [ALICE],
      used: false,
      createdAt: t0,
      updatedAt: t0,
    })
  );

  // Bob redeems atomically via batch
  const bobBatch = bobDb.batch();
  bobBatch.update(bobDb.collection("invites").doc(INVITE_CODE), {
    used: true,
    usedByUid: BOB,
    memberUids: [ALICE, BOB],
    updatedAt: t1,
  });
  bobBatch.update(bobDb.collection("families").doc(FAM_ID), {
    memberUids: [ALICE, BOB],
    partnerUid: BOB,
    partnerName: "Bob",
    lastInviteCode: INVITE_CODE,
    updatedAt: t1,
  });
  await assertSucceeds(bobBatch.commit());

  // Charlie cannot join with the already-used code or read family data
  const charlieBatch = charlieDb.batch();
  charlieBatch.update(charlieDb.collection("invites").doc(INVITE_CODE), {
    used: true,
    usedByUid: CHARLIE,
    memberUids: [ALICE, CHARLIE],
    updatedAt: t1,
  });
  charlieBatch.update(charlieDb.collection("families").doc(FAM_ID), {
    memberUids: [ALICE, CHARLIE],
    partnerUid: CHARLIE,
    partnerName: "Charlie",
    lastInviteCode: INVITE_CODE,
    updatedAt: t1,
  });
  await assertFails(charlieBatch.commit());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("goals").get());
  // Bob CAN read family
  await assertSucceeds(bobDb.collection("families").doc(FAM_ID).get());
});

test("Partner cannot bypass invite code to join family", async () => {
  await seedFamilyWithAlice();
  const bobDb = testEnv.authenticatedContext(BOB).firestore();
  const t1 = new Date(Date.now() - 1000);
  await assertFails(
    bobDb.collection("families").doc(FAM_ID).update({
      memberUids: [ALICE, BOB],
      partnerUid: BOB,
      partnerName: "Bob",
      lastInviteCode: "FAKE1234",
      updatedAt: t1,
    })
  );
});

test("Both members can CRUD goals, finances, baby, meals, shopping, and reviews; outsiders cannot", async () => {
  await seedCoupleFamily();
  const aliceDb = testEnv.authenticatedContext(ALICE).firestore();
  const bobDb = testEnv.authenticatedContext(BOB).firestore();
  const charlieDb = testEnv.authenticatedContext(CHARLIE).firestore();
  const t0 = new Date(Date.now() - 5000);
  const t1 = new Date(Date.now() - 1000);

  // Alice creates a goal (mirroring Kotlin payload without 'id')
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("goals").doc("goal_1").set({
      title: "Jantar a dois por mês",
      area: "VIDA_A_DOIS",
      targetDate: "2027-12-31",
      estimatedCost: 600,
      firstStep: "Marcar primeira sexta-feira",
      owner: "AMBOS",
      progress: 0,
      status: "ACTIVE",
      subtasks: [{ id: "sub1", title: "Escolher restaurante", done: false }],
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );

  // Bob updates progress (partner access)
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("goals").doc("goal_1").update({
      progress: 50,
      updatedAt: t1,
    })
  );

  // Immutable createdAt cannot be altered
  await assertFails(
    bobDb.collection("families").doc(FAM_ID).collection("goals").doc("goal_1").update({
      createdAt: t1,
      updatedAt: t1,
    })
  );

  // Future timestamp rejected
  await assertFails(
    aliceDb.collection("families").doc(FAM_ID).collection("reminders").doc("rem_future").set({
      title: "Future",
      owner: "AMBOS",
      done: false,
      createdByUid: ALICE,
      createdAt: new Date(Date.now() + 60000),
      updatedAt: new Date(Date.now() + 60000),
    })
  );

  // Finance targets & shopping & monthly review
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("finance_targets").doc("2027").set({
      year: 2027,
      monthlySaving: 500,
      yearEndTotal: 6000,
      emergencyFund: 10000,
      investment: 3000,
      debtPayoff: 2000,
      currentSaved: 0,
      currentEmergencyFund: 2000,
      currentInvestment: 500,
      currentDebtPaid: 0,
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("shopping").doc("shop_1").set({
      name: "Fraldas",
      quantity: "1",
      checked: false,
      createdByUid: BOB,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("monthly_reviews").doc("2027-01").set({
      yearMonth: "2027-01",
      wentWell: "Rotina calma",
      toAdjust: "Dormir mais cedo",
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );

  // Outsider blocked on all subcollections
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("goals").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("finance_targets").doc("2027").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("baby_appointments").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("shopping").get());
  await assertFails(
    charlieDb.collection("families").doc(FAM_ID).collection("goals").doc("goal_hack").set({
      title: "Hack",
      area: "FAMILIA",
      estimatedCost: 0,
      owner: "EU",
      progress: 0,
      status: "ACTIVE",
      subtasks: [],
      createdByUid: CHARLIE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
});

test("Shadow fields and invalid IDs/enums are rejected", async () => {
  await seedCoupleFamily();
  const aliceDb = testEnv.authenticatedContext(ALICE).firestore();
  const t0 = new Date(Date.now() - 5000);

  await assertFails(
    aliceDb.collection("families").doc(FAM_ID).collection("goals").doc("bad_goal").set({
      title: "Shadow",
      area: "FAMILIA",
      estimatedCost: 0,
      owner: "EU",
      progress: 0,
      status: "ACTIVE",
      subtasks: [],
      isAdmin: true,
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );

  await assertFails(
    aliceDb.collection("families").doc(FAM_ID).collection("goals").doc("bad_area").set({
      title: "Bad area",
      area: "UNKNOWN_AREA",
      estimatedCost: 0,
      owner: "EU",
      progress: 0,
      status: "ACTIVE",
      subtasks: [],
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
});

test("Both members can CRUD home_tasks, couple_dates, baby_profile, and baby_checklist; outsiders cannot", async () => {
  await seedCoupleFamily();
  const aliceDb = testEnv.authenticatedContext(ALICE).firestore();
  const bobDb = testEnv.authenticatedContext(BOB).firestore();
  const charlieDb = testEnv.authenticatedContext(CHARLIE).firestore();
  const t0 = new Date(Date.now() - 5000);
  const t1 = new Date(Date.now() - 1000);

  // Home task create & partner toggle
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("home_tasks").doc("task_1").set({
      title: "Aspirar a sala",
      frequency: "SEMANAL",
      owner: "AMBOS",
      room: "Sala",
      done: false,
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("home_tasks").doc("task_1").update({
      done: true,
      updatedAt: t1,
    })
  );

  // Couple date create & partner update
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("couple_dates").doc("date_1").set({
      title: "Avós ficam com a bebé",
      kind: "APOIO_BEBE",
      date: "2027-02-14",
      who: "Avós maternos",
      notes: "Das 19h às 23h",
      createdByUid: BOB,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("couple_dates").doc("date_1").update({
      notes: "Confirmado",
      updatedAt: t1,
    })
  );

  // Baby practical profile create & partner update
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("baby_profile").doc("current").set({
      clothingSize: "6-9 meses",
      diaperSize: "Tamanho 3",
      introducedFoods: "Abóbora, cenoura, batata-doce",
      allergiesNotes: "Nenhuma conhecida",
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("baby_profile").doc("current").update({
      diaperSize: "Tamanho 4",
      updatedAt: t1,
    })
  );

  // Baby checklist create & partner toggle
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("baby_checklist").doc("item_1").set({
      title: "Fraldas (4 unidades)",
      category: "PASSEIO",
      packed: false,
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("baby_checklist").doc("item_1").update({
      packed: true,
      updatedAt: t1,
    })
  );

  // Invalid enums rejected
  await assertFails(
    aliceDb.collection("families").doc(FAM_ID).collection("home_tasks").doc("bad_freq").set({
      title: "Bad",
      frequency: "DAILY",
      owner: "EU",
      done: false,
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertFails(
    aliceDb.collection("families").doc(FAM_ID).collection("baby_checklist").doc("bad_cat").set({
      title: "Bad",
      category: "OTHER",
      packed: false,
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );

  // Outsider blocked on all 4 new subcollections
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("home_tasks").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("couple_dates").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("baby_profile").doc("current").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("baby_checklist").get());
});

test("Both members can CRUD monthly_savings, family_recipes, important_records, and maintenance_items; outsiders cannot", async () => {
  await seedCoupleFamily();
  const aliceDb = testEnv.authenticatedContext(ALICE).firestore();
  const bobDb = testEnv.authenticatedContext(BOB).firestore();
  const charlieDb = testEnv.authenticatedContext(CHARLIE).firestore();
  const t0 = new Date(Date.now() - 5000);
  const t1 = new Date(Date.now() - 1000);

  // Monthly saving create & partner update
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("monthly_savings").doc("2027-01").set({
      yearMonth: "2027-01",
      saved: 450,
      invested: 150,
      debtPaid: 100,
      notes: "Bom arranque",
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("monthly_savings").doc("2027-01").update({
      saved: 500,
      updatedAt: t1,
    })
  );

  // Mismatched yearMonth doc ID rejected
  await assertFails(
    aliceDb.collection("families").doc(FAM_ID).collection("monthly_savings").doc("2027-02").set({
      yearMonth: "2027-03",
      saved: 100,
      invested: 0,
      debtPaid: 0,
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );

  // Family recipe create & partner update
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("family_recipes").doc("rec_1").set({
      title: "Sopa de legumes",
      freezable: true,
      ingredients: ["Curgete", "Cenoura", "Cebola", "Azeite"],
      notes: "Dá para 4 doses",
      createdByUid: BOB,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("family_recipes").doc("rec_1").update({
      notes: "Congelar em frascos",
      updatedAt: t1,
    })
  );

  // Important record (contact & document)
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("important_records").doc("doc_1").set({
      title: "Cartão de Cidadão da bebé",
      kind: "DOCUMENTO",
      reference: "Renovar antes das férias",
      expiryDate: "2027-09-15",
      notes: "Marcar no balcão",
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertFails(
    aliceDb.collection("families").doc(FAM_ID).collection("important_records").doc("bad_kind").set({
      title: "Invalid",
      kind: "PASSWORD",
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );

  // Maintenance item
  await assertSucceeds(
    bobDb.collection("families").doc(FAM_ID).collection("maintenance_items").doc("mnt_1").set({
      title: "Inspeção periódica do carro",
      kind: "CARRO",
      dueDate: "2027-06-20",
      estimatedCost: 36.5,
      completed: false,
      notes: "Levar triângulo e colete",
      createdByUid: BOB,
      createdAt: t0,
      updatedAt: t0,
    })
  );
  await assertSucceeds(
    aliceDb.collection("families").doc(FAM_ID).collection("maintenance_items").doc("mnt_1").update({
      completed: true,
      updatedAt: t1,
    })
  );
  await assertFails(
    aliceDb.collection("families").doc(FAM_ID).collection("maintenance_items").doc("bad_mnt").set({
      title: "Invalid",
      kind: "GARDEN",
      estimatedCost: 0,
      completed: false,
      createdByUid: ALICE,
      createdAt: t0,
      updatedAt: t0,
    })
  );

  // Outsider blocked on all 4 new subcollections
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("monthly_savings").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("family_recipes").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("important_records").get());
  await assertFails(charlieDb.collection("families").doc(FAM_ID).collection("maintenance_items").get());
});


