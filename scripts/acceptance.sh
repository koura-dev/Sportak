#!/usr/bin/env bash
# Acceptance tests against the live API: double booking and meal-plan adherence.
set -u
API="https://sportak-api-kappa.vercel.app"
PW="Str0ngPass!23"
STAMP=$(date +%s)

say() { printf '\n=== %s\n' "$1"; }
j() { jq -c "$@"; }

reg() { # role name phone -> token
  curl -s -X POST "$API/api/auth/register" -H 'content-type: application/json' \
    -d "{\"role\":\"$1\",\"name\":\"$2\",\"phone\":\"$3\",\"password\":\"$PW\"}" | jq -r '.tokens.accessToken // empty'
}
login() {
  curl -s -X POST "$API/api/auth/login" -H 'content-type: application/json' \
    --data-binary "{\"identifier\":\"$1\",\"password\":\"$PW\"}" | jq -r '.tokens.accessToken // empty'
}

CPHONE="+2011${STAMP: -8}1"
T1PHONE="+2011${STAMP: -8}2"
T2PHONE="+2011${STAMP: -8}3"

say "register captain $CPHONE"
CTOK=$(reg captain "QA Captain $STAMP" "$CPHONE"); echo "captain token: ${CTOK:0:12}..."
say "register trainee 1 $T1PHONE"
T1TOK=$(reg trainee "QA Trainee One $STAMP" "$T1PHONE"); echo "t1 token: ${T1TOK:0:12}..."
say "register trainee 2 $T2PHONE"
T2TOK=$(reg trainee "QA Trainee Two $STAMP" "$T2PHONE"); echo "t2 token: ${T2TOK:0:12}..."

CID=$(curl -s "$API/api/me" -H "authorization: Bearer $CTOK" | jq -r '.user.id')
echo "captain id: $CID"

say "captain creates a plan"
PLAN=$(curl -s -X POST "$API/api/plans" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d '{"name":"QA Plan","price":500,"period":"شهر واحد"}')
PID=$(echo "$PLAN" | jq -r '.plan.id'); echo "plan: $PID"

say "captain sets a Vodafone Cash number"
curl -s -X PUT "$API/api/captains/me/payment-methods" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d '{"methods":[{"method":"vodafone_cash","accountNumber":"01012345678"}]}' | jq -c '{methods:(.methods|length), err:.error}'

say "both trainees request the plan"
S1=$(curl -s -X POST "$API/api/subscriptions" -H "authorization: Bearer $T1TOK" -H 'content-type: application/json' -d "{\"planId\":\"$PID\",\"paymentMethod\":\"vodafone_cash\",\"reference\":\"QA-1\"}")
S2=$(curl -s -X POST "$API/api/subscriptions" -H "authorization: Bearer $T2TOK" -H 'content-type: application/json' -d "{\"planId\":\"$PID\",\"paymentMethod\":\"vodafone_cash\",\"reference\":\"QA-2\"}")
SID1=$(echo "$S1" | jq -r '.subscription.id'); SID2=$(echo "$S2" | jq -r '.subscription.id')
echo "subscriptions: $SID1 / $SID2"

say "captain approves both"
curl -s -X POST "$API/api/subscriptions/$SID1/approve" -H "authorization: Bearer $CTOK" | jq -c '{status:.subscription.status, err:.error}'
curl -s -X POST "$API/api/subscriptions/$SID2/approve" -H "authorization: Bearer $CTOK" | jq -c '{status:.subscription.status, err:.error}'

say "captain sets availability for today and tomorrow 18:00-21:00"
TODAY=$(date +%w); TOMORROW=$(( (TODAY + 1) % 7 ))
curl -s -X PUT "$API/api/captains/me/availability" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d "{\"weekly\":[{\"weekday\":$TODAY,\"startTime\":\"18:00\",\"endTime\":\"21:00\"},{\"weekday\":$TOMORROW,\"startTime\":\"18:00\",\"endTime\":\"21:00\"}]}" | jq -c '{weekly:(.weekly|length), err:.error}'

say "free slots as trainee 1"
SLOTS=$(curl -s "$API/api/captains/$CID/availability" -H "authorization: Bearer $T1TOK")
echo "$SLOTS" | jq -c '{slots:(.slots|length), first:.slots[0], second:.slots[1]}'
SLOT1=$(echo "$SLOTS" | jq -r '.slots[0]'); SLOT2=$(echo "$SLOTS" | jq -r '.slots[1]')

say "DOUBLE BOOKING: trainee 1 and trainee 2 book $SLOT1 at the same moment"
curl -s -o /tmp/r1.json -w "trainee1 http %{http_code}\n" -X POST "$API/api/bookings" -H "authorization: Bearer $T1TOK" -H 'content-type: application/json' -d "{\"captainId\":\"$CID\",\"startsAt\":\"$SLOT1\"}" &
curl -s -o /tmp/r2.json -w "trainee2 http %{http_code}\n" -X POST "$API/api/bookings" -H "authorization: Bearer $T2TOK" -H 'content-type: application/json' -d "{\"captainId\":\"$CID\",\"startsAt\":\"$SLOT1\"}" &
wait
echo "trainee1 response:"; cat /tmp/r1.json | jq -c '{status:.session.status, err:.error}'
echo "trainee2 response:"; cat /tmp/r2.json | jq -c '{status:.session.status, err:.error}'

say "SAME TRAINEE, OVERLAPPING: trainee 1 takes $SLOT2, then tries $SLOT2 again"
curl -s -X POST "$API/api/bookings" -H "authorization: Bearer $T1TOK" -H 'content-type: application/json' -d "{\"captainId\":\"$CID\",\"startsAt\":\"$SLOT2\"}" | jq -c '{status:.session.status, err:.error}'
curl -s -X POST "$API/api/bookings" -H "authorization: Bearer $T1TOK" -H 'content-type: application/json' -d "{\"captainId\":\"$CID\",\"startsAt\":\"$SLOT2\"}" | jq -c '{status:.session.status, err:.error}'

say "MEAL PLAN: captain creates a plan with two meals for trainee 1"
MP=$(curl -s -X POST "$API/api/meal-plans" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' \
  -d "{\"traineeId\":\"$(curl -s "$API/api/me" -H "authorization: Bearer $T1TOK" | jq -r '.user.id')\",\"title\":\"QA meal plan\",\"meals\":[{\"name\":\"الفطار\",\"timeLabel\":\"8:00 ص\",\"items\":[{\"name\":\"شوفان\",\"quantity\":\"80 جم\"}]},{\"name\":\"الغدا\",\"timeLabel\":\"2:00 م\",\"items\":[]}]}")
MPID=$(echo "$MP" | jq -r '.plan.id'); M1=$(echo "$MP" | jq -r '.plan.meals[0].id'); M2=$(echo "$MP" | jq -r '.plan.meals[1].id')
echo "plan $MPID meals: $M1 / $M2"

say "trainee 1 marks breakfast eaten"
curl -s -X POST "$API/api/meal-plans/$MPID/adherence" -H "authorization: Bearer $T1TOK" -H 'content-type: application/json' -d "{\"mealId\":\"$M1\",\"status\":\"done\"}" | jq -c '{meals:(.plan.meals|length), adherence:.plan.adherence}'

say "captain ADDS a third meal, then trainee 1 reloads the plan"
curl -s -X POST "$API/api/meal-plans/$MPID/meals" -H "authorization: Bearer $CTOK" -H 'content-type: application/json' -d '{"name":"العشا","timeLabel":"9:00 م"}' | jq -c '{meals:(.plan.meals|length)}'
curl -s "$API/api/meal-plans/$MPID" -H "authorization: Bearer $T1TOK" | jq -c '{meals:(.plan.meals|length), adherence:.plan.adherence}'

say "captain DELETES the eaten meal ($M1), then trainee 1 reloads"
curl -s -X DELETE "$API/api/meals/$M1" -H "authorization: Bearer $CTOK" | jq -c .
curl -s "$API/api/meal-plans/$MPID" -H "authorization: Bearer $T1TOK" | jq -c '{meals:(.plan.meals|length), names:[.plan.meals[].name], adherence:.plan.adherence}'

say "trainee marks the remaining meal skipped, then captain reorders by adding a meal first"
curl -s -X POST "$API/api/meal-plans/$MPID/adherence" -H "authorization: Bearer $T1TOK" -H 'content-type: application/json' -d "{\"mealId\":\"$M2\",\"status\":\"skipped\"}" | jq -c '{adherence:.plan.adherence}'
curl -s "$API/api/meal-plans/$MPID" -H "authorization: Bearer $T1TOK" | jq -c '{meals:(.plan.meals|length), adherence:.plan.adherence}'

echo
echo "done."
