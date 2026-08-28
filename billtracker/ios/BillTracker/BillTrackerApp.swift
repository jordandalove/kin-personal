import SwiftUI

@main
struct BillTrackerApp: App {
    var body: some Scene {
        WindowGroup {
            RootTabView()
        }
    }
}

struct RootTabView: View {
    var body: some View {
        TabView {
            DashboardView()
                .tabItem { Label("This Week", systemImage: "calendar") }

            BillsListView()
                .tabItem { Label("Bills", systemImage: "list.bullet.rectangle") }

            ConnectBankView()
                .tabItem { Label("Bank", systemImage: "building.columns") }
        }
    }
}
