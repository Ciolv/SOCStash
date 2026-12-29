// SPDX-FileCopyrightText: 2026 Ciolv <Ciolv@proton.me>
//
// SPDX-License-Identifier: EUPL-1.2

using SOCStash.Core.Stashes;

namespace SOCStash.Core.Tests.Stashes;

public sealed class BookmarkTests
{
    [Theory]
    [InlineData("javascript:alert(1)")]
    [InlineData("ftp://example.org")]
    [InlineData("https://a:b@example.org/")]
    [InlineData("https://example.org/\n")]
    public void UnsafeUrlsAreRejected(string url) => Assert.False(new Bookmark(url, null).Valid);

    [Fact]
    public void ChangesPreserveExactUrlsRejectStaleWritesAndRetainManualOrder()
    {
        Stash stash = new(Guid.NewGuid(), 1, DateTimeOffset.UnixEpoch, []);
        Bookmark first = new("https://example.org/?q=A", "Example");
        Bookmark second = new("https://example.org/?q=a", null);
        var saved = new BookmarkEdit([], [first, second]).Apply(stash)!;
        Assert.Null(new BookmarkEdit([], [second]).Apply(saved));
        Assert.Null(new BookmarkEdit(saved.Bookmarks, [first, first]).Apply(saved));
        var moved = new BookmarkEdit(saved.Bookmarks, [second, first]).Apply(saved)!;
        Assert.Equal("- <https://example.org/?q=a>\n- [Example](<https://example.org/?q=A>)",
            NoteMacros.Resolve("bookmarks", moved, "Case", DateTimeOffset.UnixEpoch));
    }
}
