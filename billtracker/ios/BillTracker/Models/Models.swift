import Foundation

struct Bill: Identifiable, Codable, Hashable {
    let id: String
    var name: String
    var amount: Double
    var dueDay: Int?
    var dueDate: Date?
    var recurring: Bool
    var autopay: Bool
    var category: String?
    var payments: [BillPayment]?

    /// Whether this bill has been paid for the given "YYYY-MM" period.
    func isPaid(forPeriod periodKey: String) -> Bool {
        payments?.contains { $0.periodKey == periodKey } ?? false
    }
}

struct BillPayment: Identifiable, Codable, Hashable {
    let id: String
    let billId: String
    let amount: Double
    let paidDate: Date
    let periodKey: String
}

struct WeeklyBillDue: Identifiable, Codable, Hashable {
    let id: String
    let name: String
    let amount: Double
}

struct WeeklySummary: Codable {
    let weekStart: Date
    let weekEnd: Date
    let weeklyBudget: Double
    let spentThisWeek: Double
    let billsDueThisWeek: [WeeklyBillDue]
    let billsDueTotal: Double
    let leftoverThisWeek: Double
}

struct PlaidLinkTokenResponse: Codable {
    let linkToken: String
}

struct ConnectedItem: Identifiable, Codable, Hashable {
    let id: String
    let institution: String?
    let createdAt: Date
}

/// Current month as "YYYY-MM", matching the backend's periodKey convention.
enum Period {
    static func current(_ date: Date = Date()) -> String {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM"
        f.calendar = Calendar(identifier: .gregorian)
        f.timeZone = .current
        return f.string(from: date)
    }
}
