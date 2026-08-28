import SwiftUI

struct AddBillView: View {
    @Environment(\.dismiss) private var dismiss

    @State private var name = ""
    @State private var amountText = ""
    @State private var dueDay = 1
    @State private var autopay = false

    let onSave: (_ name: String, _ amount: Double, _ dueDay: Int?, _ autopay: Bool) -> Void

    private var amount: Double? { Double(amountText) }
    private var canSave: Bool { !name.isEmpty && amount != nil }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Name (e.g. Rent)", text: $name)
                    TextField("Amount", text: $amountText)
                        .keyboardType(.decimalPad)
                }

                Section("Due date") {
                    Stepper("Day \(dueDay) of the month", value: $dueDay, in: 1...31)
                }

                Toggle("Autopay", isOn: $autopay)
            }
            .navigationTitle("Add Bill")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") {
                        onSave(name, amount ?? 0, dueDay, autopay)
                        dismiss()
                    }
                    .disabled(!canSave)
                }
            }
        }
    }
}

#Preview {
    AddBillView { _, _, _, _ in }
}
