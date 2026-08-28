import Foundation

enum APIError: Error, LocalizedError {
    case server(status: Int, message: String)
    case decoding(Error)

    var errorDescription: String? {
        switch self {
        case .server(let status, let message): return "Server error \(status): \(message)"
        case .decoding(let error): return "Failed to decode response: \(error)"
        }
    }
}

/// Thin wrapper around the billtracker backend REST API.
final class APIClient {
    static let shared = APIClient()

    private let session: URLSession
    private let decoder: JSONDecoder
    private let encoder: JSONEncoder

    init(session: URLSession = .shared) {
        self.session = session

        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        self.decoder = decoder

        let encoder = JSONEncoder()
        encoder.dateEncodingStrategy = .iso8601
        self.encoder = encoder
    }

    // MARK: Summary

    func fetchSummary() async throws -> WeeklySummary {
        try await get("/summary")
    }

    func setWeeklyBudget(amount: Double) async throws {
        try await post("/summary/budget", body: ["amount": amount])
    }

    // MARK: Bills

    func fetchBills() async throws -> [Bill] {
        try await get("/bills")
    }

    func createBill(name: String, amount: Double, dueDay: Int?, autopay: Bool, category: String?) async throws -> Bill {
        try await post("/bills", body: [
            "name": name,
            "amount": amount,
            "dueDay": dueDay as Any,
            "recurring": true,
            "autopay": autopay,
            "category": category as Any,
        ])
    }

    func deleteBill(id: String) async throws {
        try await delete("/bills/\(id)")
    }

    func markBillPaid(id: String, periodKey: String) async throws {
        try await post("/bills/\(id)/pay", body: ["periodKey": periodKey])
    }

    func markBillUnpaid(id: String, periodKey: String) async throws {
        try await delete("/bills/\(id)/pay/\(periodKey)")
    }

    // MARK: Plaid

    func createLinkToken() async throws -> String {
        let response: PlaidLinkTokenResponse = try await post("/plaid/link-token", body: [:])
        return response.linkToken
    }

    func exchangePublicToken(_ publicToken: String) async throws -> ConnectedItem {
        try await post("/plaid/exchange", body: ["publicToken": publicToken])
    }

    func syncTransactions() async throws {
        try await post("/plaid/sync", body: [:]) as EmptyResponse
    }

    func fetchConnectedItems() async throws -> [ConnectedItem] {
        try await get("/plaid/items")
    }

    // MARK: Core request helpers

    private func get<T: Decodable>(_ path: String) async throws -> T {
        try await send(path: path, method: "GET", body: Optional<[String: Any]>.none)
    }

    private func post<T: Decodable>(_ path: String, body: [String: Any]) async throws -> T {
        try await send(path: path, method: "POST", body: body)
    }

    private func delete(_ path: String) async throws {
        _ = try await send(path: path, method: "DELETE", body: Optional<[String: Any]>.none) as EmptyResponse
    }

    private func send<T: Decodable>(path: String, method: String, body: [String: Any]?) async throws -> T {
        var request = URLRequest(url: Config.backendBaseURL.appendingPathComponent(path))
        request.httpMethod = method
        request.setValue(Config.apiKey, forHTTPHeaderField: "x-api-key")

        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }

        let (data, response) = try await session.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0

        guard (200..<300).contains(status) else {
            let message = String(data: data, encoding: .utf8) ?? "unknown error"
            throw APIError.server(status: status, message: message)
        }

        if data.isEmpty, let empty = EmptyResponse() as? T {
            return empty
        }

        do {
            return try decoder.decode(T.self, from: data)
        } catch {
            throw APIError.decoding(error)
        }
    }
}

/// Placeholder for endpoints that return no body (204/empty 200).
struct EmptyResponse: Codable {}
