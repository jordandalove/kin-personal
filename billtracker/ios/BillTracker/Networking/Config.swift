import Foundation

enum Config {
    /// Point this at your backend. Use your Mac's LAN IP (not localhost) when testing
    /// on a physical device, e.g. "http://192.168.1.23:4000".
    static let backendBaseURL = URL(string: "http://localhost:4000")!

    /// Must match APP_API_KEY in billtracker/backend/.env.
    static let apiKey = "change-me"
}
