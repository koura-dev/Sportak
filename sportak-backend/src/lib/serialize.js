'use strict';

const num = (value) => (value === null || value === undefined ? null : Number(value));
const iso = (value) => (value ? new Date(value).toISOString() : null);

function user(row) {
  if (!row) return null;
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    phone: row.phone,
    email: row.email,
    avatarUrl: row.avatar_url,
    sport: row.sport,
    city: row.city,
    level: row.level,
    goal: row.goal,
    age: row.age,
    verified: row.verified,
    instapayHandle: row.instapay_handle ?? null,
    emailVerified: Boolean(row.email_verified_at),
    createdAt: iso(row.created_at),
  };
}

/** A captain as a trainee sees them in discovery and on the profile screen. */
function captainCard(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    bio: row.bio,
    category: row.category,
    tags: row.tags || [],
    rating: num(row.rating),
    reviewsCount: row.reviews_count,
    traineesCount: row.trainees_count,
    experienceYears: row.experience_years,
    achievements: row.achievements,
    avatarUrl: row.avatar_url,
    city: row.city,
    verified: row.verified,
    priceFrom: num(row.price_from),
  };
}

function plan(row) {
  return {
    id: row.id,
    captainId: row.captain_id,
    name: row.name,
    description: row.description,
    price: num(row.price),
    period: row.period,
    popular: row.popular,
    discount: row.discount,
    features: row.features || [],
    active: row.active,
    createdAt: iso(row.created_at),
  };
}

function subscription(row) {
  return {
    id: row.id,
    traineeId: row.trainee_id,
    captainId: row.captain_id,
    planId: row.plan_id,
    status: row.status,
    price: num(row.price),
    period: row.period,
    startDate: iso(row.start_date),
    endDate: iso(row.end_date),
    paymentMethod: row.payment_method,
    receiptUrl: row.receipt_url,
    note: row.note,
    createdAt: iso(row.created_at),
    traineeName: row.trainee_name ?? undefined,
    captainName: row.captain_name ?? undefined,
    planName: row.plan_name ?? undefined,
  };
}

function session(row) {
  return {
    id: row.id,
    captainId: row.captain_id,
    traineeId: row.trainee_id,
    title: row.title,
    scheduledAt: iso(row.scheduled_at),
    durationMinutes: row.duration_minutes,
    status: row.status,
    notes: row.notes,
    traineeName: row.trainee_name ?? undefined,
    captainName: row.captain_name ?? undefined,
  };
}

function message(row) {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    text: row.text,
    readAt: iso(row.read_at),
    createdAt: iso(row.created_at),
  };
}

function measurement(row) {
  return {
    id: row.id,
    traineeId: row.trainee_id,
    loggedBy: row.logged_by ?? row.trainee_id,
    weight: num(row.weight),
    height: num(row.height),
    bodyFat: num(row.body_fat),
    chest: num(row.chest),
    waist: num(row.waist),
    arms: num(row.arms),
    thighs: num(row.thighs),
    notes: row.notes,
    loggedAt: iso(row.logged_at),
  };
}

function review(row) {
  return {
    id: row.id,
    captainId: row.captain_id,
    traineeId: row.trainee_id,
    traineeName: row.trainee_name ?? undefined,
    rating: row.rating,
    comment: row.comment,
    createdAt: iso(row.created_at),
  };
}

function exerciseRow(row) {
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    name: row.name,
    muscleGroup: row.muscle_group,
    sets: row.sets,
    reps: row.reps,
    restSeconds: row.rest_seconds,
    completed: row.completed,
    orderIndex: row.order_index,
  };
}

function program(row, days = []) {
  return {
    id: row.id,
    captainId: row.captain_id,
    traineeId: row.trainee_id,
    name: row.name,
    description: row.description,
    isTemplate: row.is_template,
    active: row.active,
    createdAt: iso(row.created_at),
    days,
  };
}

function conversation(row) {
  return {
    id: row.id,
    peer: {
      id: row.peer_id,
      name: row.peer_name,
      avatarUrl: row.peer_avatar_url,
      role: row.peer_role,
    },
    lastMessage: row.last_message,
    lastMessageAt: iso(row.last_message_at),
    unreadCount: Number(row.unread_count || 0),
  };
}

module.exports = {
  user,
  captainCard,
  plan,
  subscription,
  session,
  message,
  measurement,
  review,
  exerciseRow,
  program,
  conversation,
};
