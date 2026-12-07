// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
// SPDX-License-Identifier: EUPL-1.2

function frameFor(tabId) {
  return browser.webNavigation.getFrame({ tabId, frameId: 0 });
}

function nextNavigation(event, tabId, url) {
  return new Promise((resolve) => {
    function listener(details) {
      if (
        details.tabId === tabId &&
        details.frameId === 0 &&
        details.url === url
      ) {
        event.removeListener(listener);
        resolve(details);
      }
    }
    event.addListener(listener);
  });
}

async function attemptEntry(tabId, documentId) {
  try {
    const [result] = await browser.scripting.executeScript({
      target: { tabId, documentIds: [documentId] },
      injectImmediately: true,
      files: ["entry.js"],
    });
    return result?.documentId === documentId && !result.error
      ? "entered"
      : "no-entry";
  } catch (error) {
    return { rejected: error.message };
  }
}

document.querySelector("#dispatch").addEventListener("click", async (event) => {
  event.currentTarget.disabled = true;
  const output = document.querySelector("#dispatch-result");
  const ids = [];
  try {
    if (!(await browser.permissions.request({ origins: [origin] }))) {
      throw new Error("Fixture host access was not granted.");
    }
    const [existing, changing] = await openFixtures(
      ["/accepted", "/same-document"],
      ids,
    );
    const accepted = await frameFor(existing.id);
    const beforeHistory = await frameFor(changing.id);
    const historyChange = nextNavigation(
      browser.webNavigation.onHistoryStateUpdated,
      changing.id,
      fixture + "/rejected",
    );
    const positive = await attemptEntry(existing.id, accepted.documentId);
    const committed = nextNavigation(
      browser.webNavigation.onCommitted,
      existing.id,
      fixture + "/accepted-next",
    );
    await browser.tabs.update(existing.id, { url: fixture + "/accepted-next" });
    const next = await committed;
    const newDocument = await attemptEntry(existing.id, next.documentId);
    const replacedDocument = await attemptEntry(
      existing.id,
      accepted.documentId,
    );
    const afterHistory = await historyChange;
    const sameDocument = await attemptEntry(
      changing.id,
      beforeHistory.documentId,
    );
    await browser.permissions.remove({ origins: [origin] });
    const grantRevoked = !(await browser.permissions.contains({
      origins: [origin],
    }));
    const withoutGrant = await attemptEntry(existing.id, next.documentId);
    await new Promise((resolve) => setTimeout(resolve, 750));
    output.textContent = JSON.stringify(
      {
        granted: true,
        positive,
        newDocument,
        replacedDocument,
        sameDocumentIdentity:
          beforeHistory.documentId === afterHistory.documentId,
        sameDocument,
        grantRevoked,
        withoutGrant,
        entries: observations
          .filter(({ tabId }) => ids.includes(tabId))
          .map(({ url }) => url),
      },
      null,
      2,
    );
  } catch (error) {
    output.textContent = String(error);
  } finally {
    if (ids.length > 0) {
      await browser.tabs.remove(ids);
    }
  }
});
