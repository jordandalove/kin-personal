import Foundation

@MainActor
final class DashboardViewModel: ObservableObject {
    @Published var summary: WeeklySummary?
    @Published var isLoading = false
    @Published var errorMessage: String?

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    func load() async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        do {
            summary = try await api.fetchSummary()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    /// Pulls fresh transactions from Plaid, then refreshes the summary.
    func syncAndReload() async {
        do {
            try await api.syncTransactions()
        } catch {
            errorMessage = error.localizedDescription
        }
        await load()
    }
}
