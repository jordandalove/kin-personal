import SwiftUI

struct DashboardView: View {
    @StateObject private var viewModel = DashboardViewModel()

    var body: some View {
        NavigationStack {
            content
                .navigationTitle("This Week")
                .toolbar {
                    ToolbarItem(placement: .navigationBarTrailing) {
                        Button {
                            Task { await viewModel.syncAndReload() }
                        } label: {
                            Image(systemName: "arrow.clockwise")
                        }
                        .disabled(viewModel.isLoading)
                    }
                }
                .task { await viewModel.load() }
                .refreshable { await viewModel.load() }
        }
    }

    @ViewBuilder
    private var content: some View {
        if let error = viewModel.errorMessage {
            ContentUnavailableView("Couldn't load", systemImage: "wifi.slash", description: Text(error))
        } else if let summary = viewModel.summary {
            summaryList(summary)
        } else if viewModel.isLoading {
            ProgressView()
        }
    }

    private func summaryList(_ summary: WeeklySummary) -> some View {
        List {
            Section {
                VStack(alignment: .leading, spacing: 8) {
                    Text("Left this week")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                    Text(summary.leftoverThisWeek, format: .currency(code: "USD"))
                        .font(.system(size: 44, weight: .bold, design: .rounded))
                        .foregroundStyle(summary.leftoverThisWeek >= 0 ? .primary : .red)
                }
                .padding(.vertical, 8)
            }

            Section("Spent so far") {
                LabeledContent("This week") {
                    Text(summary.spentThisWeek, format: .currency(code: "USD"))
                }
                LabeledContent("Weekly budget") {
                    Text(summary.weeklyBudget, format: .currency(code: "USD"))
                }
            }

            if !summary.billsDueThisWeek.isEmpty {
                Section("Bills due this week") {
                    ForEach(summary.billsDueThisWeek) { bill in
                        LabeledContent(bill.name) {
                            Text(bill.amount, format: .currency(code: "USD"))
                        }
                    }
                    LabeledContent("Total due") {
                        Text(summary.billsDueTotal, format: .currency(code: "USD"))
                    }
                    .fontWeight(.semibold)
                }
            }
        }
    }
}

#Preview {
    DashboardView()
}
