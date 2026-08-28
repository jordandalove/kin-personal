import SwiftUI
// Add Plaid's LinkKit via Xcode > File > Add Package Dependencies:
// https://github.com/plaid/plaid-link-ios
// Then uncomment the import below and the Link-launching code in `connect()`.
// import LinkKit

struct ConnectBankView: View {
    @State private var connectedItems: [ConnectedItem] = []
    @State private var isConnecting = false
    @State private var errorMessage: String?

    var body: some View {
        NavigationStack {
            List {
                Section("Connected accounts") {
                    if connectedItems.isEmpty {
                        Text("No bank connected yet")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(connectedItems) { item in
                            Text(item.institution ?? "Bank")
                        }
                    }
                }

                Section {
                    Button {
                        Task { await connect() }
                    } label: {
                        if isConnecting {
                            ProgressView()
                        } else {
                            Text("Connect a bank account")
                        }
                    }
                    .disabled(isConnecting)
                }
            }
            .navigationTitle("Bank")
            .task { await loadConnectedItems() }
            .alert("Error", isPresented: .constant(errorMessage != nil), presenting: errorMessage) { _ in
                Button("OK") { errorMessage = nil }
            } message: { Text($0) }
        }
    }

    private func loadConnectedItems() async {
        do {
            connectedItems = try await APIClient.shared.fetchConnectedItems()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    /// 1. Ask our backend for a link_token.
    /// 2. Launch Plaid Link with LinkKit using that token.
    /// 3. On success, send the public_token back to our backend to exchange it.
    private func connect() async {
        isConnecting = true
        defer { isConnecting = false }

        do {
            let linkToken = try await APIClient.shared.createLinkToken()

            // --- LinkKit integration ---
            // let configuration = LinkTokenConfiguration(token: linkToken) { success in
            //     Task {
            //         do {
            //             _ = try await APIClient.shared.exchangePublicToken(success.publicToken)
            //             await loadConnectedItems()
            //         } catch {
            //             errorMessage = error.localizedDescription
            //         }
            //     }
            // }
            // let result = Plaid.create(configuration)
            // switch result {
            // case .success(let handler):
            //     guard let rootVC = UIApplication.shared.connectedScenes
            //         .compactMap({ ($0 as? UIWindowScene)?.keyWindow })
            //         .first?.rootViewController else { return }
            //     handler.open(presentUsing: .viewController(rootVC))
            // case .failure(let error):
            //     errorMessage = error.localizedDescription
            // }

            // Placeholder until LinkKit is added as a package dependency:
            errorMessage = "Got link token (\(linkToken.prefix(12))...). Add the LinkKit package and uncomment the code in ConnectBankView.connect() to open Plaid Link."
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}

#Preview {
    ConnectBankView()
}
