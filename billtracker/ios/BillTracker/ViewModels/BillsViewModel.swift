import Foundation

@MainActor
final class BillsViewModel: ObservableObject {
    @Published var bills: [Bill] = []
    @Published var isLoading = false
    @Published var errorMessage: String?

    private let api: APIClient
    let currentPeriod = Period.current()

    init(api: APIClient = .shared) {
        self.api = api
    }

    func load() async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        do {
            bills = try await api.fetchBills()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func addBill(name: String, amount: Double, dueDay: Int?, autopay: Bool) async {
        do {
            _ = try await api.createBill(name: name, amount: amount, dueDay: dueDay, autopay: autopay, category: nil)
            await load()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func delete(_ bill: Bill) async {
        do {
            try await api.deleteBill(id: bill.id)
            await load()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func togglePaid(_ bill: Bill) async {
        do {
            if bill.isPaid(forPeriod: currentPeriod) {
                try await api.markBillUnpaid(id: bill.id, periodKey: currentPeriod)
            } else {
                try await api.markBillPaid(id: bill.id, periodKey: currentPeriod)
            }
            await load()
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
