import SwiftUI

struct BillsListView: View {
    @StateObject private var viewModel = BillsViewModel()
    @State private var showingAddBill = false

    var body: some View {
        NavigationStack {
            List {
                ForEach(viewModel.bills) { bill in
                    BillRow(bill: bill, currentPeriod: viewModel.currentPeriod) {
                        Task { await viewModel.togglePaid(bill) }
                    }
                }
                .onDelete { indexSet in
                    Task {
                        for index in indexSet {
                            await viewModel.delete(viewModel.bills[index])
                        }
                    }
                }
            }
            .overlay {
                if viewModel.bills.isEmpty && !viewModel.isLoading {
                    ContentUnavailableView("No bills yet", systemImage: "list.bullet.rectangle", description: Text("Add your recurring bills to track them each month."))
                }
            }
            .navigationTitle("Bills")
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button { showingAddBill = true } label: { Image(systemName: "plus") }
                }
            }
            .sheet(isPresented: $showingAddBill) {
                AddBillView { name, amount, dueDay, autopay in
                    Task { await viewModel.addBill(name: name, amount: amount, dueDay: dueDay, autopay: autopay) }
                }
            }
            .task { await viewModel.load() }
            .refreshable { await viewModel.load() }
            .alert("Error", isPresented: .constant(viewModel.errorMessage != nil), presenting: viewModel.errorMessage) { _ in
                Button("OK") { viewModel.errorMessage = nil }
            } message: { Text($0) }
        }
    }
}

private struct BillRow: View {
    let bill: Bill
    let currentPeriod: String
    let onTogglePaid: () -> Void

    private var paid: Bool { bill.isPaid(forPeriod: currentPeriod) }

    var body: some View {
        HStack {
            Button(action: onTogglePaid) {
                Image(systemName: paid ? "checkmark.circle.fill" : "circle")
                    .foregroundStyle(paid ? .green : .secondary)
                    .font(.title3)
            }
            .buttonStyle(.plain)

            VStack(alignment: .leading) {
                Text(bill.name)
                    .strikethrough(paid)
                if let dueDay = bill.dueDay {
                    Text("Due on the \(dueDay)\(daySuffix(dueDay))")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }

            Spacer()

            Text(bill.amount, format: .currency(code: "USD"))
                .foregroundStyle(.secondary)
        }
    }

    private func daySuffix(_ day: Int) -> String {
        switch day {
        case 1, 21, 31: return "st"
        case 2, 22: return "nd"
        case 3, 23: return "rd"
        default: return "th"
        }
    }
}

#Preview {
    BillsListView()
}
