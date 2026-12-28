# Sportak: how we work / طريقة الشغل

`main` is protected. No direct pushes: every change goes through a pull request and needs at least one approving review before merge. Force pushes and branch deletion are blocked.

`main` محمي: مفيش push مباشر، وكل تغيير بيمر بـ Pull Request وموافقة واحدة على الأقل قبل الدمج. الـ force push وحذف البرانش مقفولين.

---

## العربية

### القواعد

1. برانش واحد لكل دفعة تغييرات. مش برانش لكل سطر، ومش برانش واحد لكل الشغل.
2. اسم البرانش يوصف الشغل: `feat/captain-dashboard` أو `fix/otp-timeout`.
3. الـ PR بيتفتح على `main` ومبيتدمجش غير بموافقة. مفيش دمج من غير موافقة، حتى لو اللي فاتحه admin.
4. المراجع بيسيب الملاحظات كتعليقات على الـ PR: سطر بسطر من تبويب Files changed، أو تعليق عام.
5. المنفذ بيصلح ويرد على نفس الـ PR بالـ commit SHA ونتيجة الاختبارات.
6. الـ PR اللي بيتغير بعد الموافقة محتاج موافقة تانية.

### المنفذ (Implementer)

```bash
# 1) برانش جديد من main
git checkout main
git pull
git checkout -b feat/short-name

# 2) شغل + commit + رفع
git add -A
git commit -m "feat: what changed"
git push -u origin feat/short-name

# 3) افتح PR
gh pr create --base main --head feat/short-name \
  --title "feat: what changed" \
  --body "إيه اللي اتغير / إزاي اتجرب / إيه اللي لسه مفتوح"

# 4) بعد ملاحظات المراجع: صلح على نفس البرانش
git add -A
git commit -m "fix: address review"
git push

# 5) رد على نفس الـ PR بالـ SHA ونتيجة الاختبارات
git rev-parse --short HEAD
gh pr comment <PR-number> --body "تم في <sha>. الاختبارات: <نتيجة>"
```

من غير `gh` نفس الخطوات من الموقع: Code ← زرار البرانش ← New branch، بعد كدا Compare & pull request، والتعليق من تبويب Conversation.

### المراجع (Reviewer)

```bash
gh pr list                       # البرانات المفتوحة
gh pr checkout <PR-number>       # تشوف الشغل على جهازك
gh pr diff <PR-number>           # الفرق

gh pr review <PR-number> --comment --body "ملاحظة: ..."          # ملاحظات
gh pr review <PR-number> --request-changes --body "..."          # طلب تعديل
gh pr review <PR-number> --approve --body "اتجرب واشتغل"          # موافقة
```

المراجع ما بيدمجش بنفسه. الدمج بيحصل بعد الموافقة.

### قواعد سريعة

- وصف الـ PR يقول: إيه اللي اتغير، إزاي اتجرب، وإيه اللي لسه مفتوح.
- التغيير الكبير يتقسم لبرانات صغيرة.
- أي حاجة مش متأكد منها تتكتب في الـ PR بدل ما تتخفي.

---

## English

### Rules

1. One branch per batch of changes. Not one branch per line, and not one branch for everything.
2. Branch names describe the work: `feat/captain-dashboard`, `fix/otp-timeout`.
3. A PR targets `main` and does not merge without an approving review. No exceptions, admins included.
4. The reviewer leaves findings as PR comments, on the diff in Files changed or as a general comment.
5. The implementer applies them and replies on the same PR with the commit SHA and the test results.
6. A PR that changes after approval needs a fresh approval.

### Implementer

```bash
git checkout main && git pull
git checkout -b feat/short-name

git add -A
git commit -m "feat: what changed"
git push -u origin feat/short-name

gh pr create --base main --head feat/short-name \
  --title "feat: what changed" \
  --body "what changed / how it was tested / what is still open"

# after review findings, on the same branch
git add -A && git commit -m "fix: address review" && git push
git rev-parse --short HEAD
gh pr comment <PR-number> --body "Fixed in <sha>. Tests: <result>"
```

Without `gh`, the same steps in the web UI: Code, branch dropdown, New branch, then Compare & pull request, and comment from the Conversation tab.

### Reviewer

```bash
gh pr list
gh pr checkout <PR-number>
gh pr diff <PR-number>

gh pr review <PR-number> --comment --body "finding: ..."
gh pr review <PR-number> --request-changes --body "..."
gh pr review <PR-number> --approve --body "Tested, looks right"
```

The reviewer does not merge. Merging happens after approval.

### Quick rules

- The PR description says what changed, how it was tested, and what is still open.
- Split large changes into smaller branches.
- Anything uncertain goes in the PR, not hidden.
