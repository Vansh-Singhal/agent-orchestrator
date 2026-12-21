import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useArtifactCommentsStore } from "../stores/artifact-comments-store";
import { ArtifactPageFeedback } from "./ArtifactPageFeedback";
import { TooltipProvider } from "./ui/tooltip";

const linkComments = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock("../hooks/useCloudCp", () => ({
	useCloudCp: () => ({ client: { listArtifactShareComments: linkComments.list }, ready: true, baseUrl: "https://cp.test", userId: "u-1" }),
}));

const thread = {
	id: "t1", version: 1, status: "open", anchor: { path: "body", tag: "body", textHash: "e3b0c44298fc1c14", excerpt: "" }, createdAt: "2026-12-21T00:00:00Z", updatedAt: "2026-12-21T00:00:00Z", resolvedBy: null, resolvedAt: null, sentToAgentAt: null, sentToAgentCount: 0,
	comments: [{ id: "c1", threadId: "t1", clientId: "k1", author: { id: "u-2", name: "Sam" }, body: "Add a summary", createdAt: "2026-12-21T00:00:00Z", editedAt: null, deleted: false }],
};

function renderPage(props: { noFeedback?: boolean; publishedSlug?: string | null }) {
	const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	return render(
		<QueryClientProvider client={client}>
			<TooltipProvider>
				<ArtifactPageFeedback menuActions={{ current: [] }} name="page.html" path="page.html" sessionId="sess-1" {...props}>
					<div>Page</div>
				</ArtifactPageFeedback>
			</TooltipProvider>
		</QueryClientProvider>,
	);
}

describe("ArtifactPageFeedback", () => {
	afterEach(() => {
		useArtifactCommentsStore.setState({ pending: {}, sending: [], shown: null });
		linkComments.list.mockReset();
	});

	it("shows an archived session's published page's threads from its link, with nothing to send", async () => {
		linkComments.list.mockResolvedValue({ notModified: false, etag: "\"r0-v1-all\"", snapshot: { version: 1, currentVersion: 1, revision: 0, you: { userId: "u-1", isOwner: true }, threads: [thread] } });
		renderPage({ noFeedback: true, publishedSlug: "page-link" });
		expect(await screen.findByRole("button", { name: "Send 1 in chat" })).toBeDisabled();
		expect(screen.getByTestId("local-threads-footer")).toBeInTheDocument();
	});

	it("shows no threads for an archived session's unpublished page", () => {
		renderPage({ noFeedback: true });
		expect(screen.queryByTestId("local-threads-footer")).not.toBeInTheDocument();
		expect(linkComments.list).not.toHaveBeenCalled();
	});
});
