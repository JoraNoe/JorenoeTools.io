
using System.Windows;
using System.Windows.Controls;
using JorenoeTools.PublishManager.Views;

namespace JorenoeTools.PublishManager;

public partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();

        Navigate("Overview");
    }

    private void Navigate_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button button &&
            button.Tag is string page)
        {
            Navigate(page);
        }
    }

    private void Navigate(string page)
    {
        switch (page)
        {
            case "Overview":

                PageTitle.Text = "发布管理中心";
                PageDescription.Text = "GitHub 仓库数据概览";

                PageContent.Content = new OverviewView();

                break;

            case "Releases":

                PageTitle.Text = "Releases 管理";
                PageDescription.Text = "创建、编辑和管理 GitHub Releases";

                PageContent.Content = new ReleasesView();

                break;

            case "Issues":

                PageTitle.Text = "Issues 管理";
                PageDescription.Text = "管理仓库 Issues";

                PageContent.Content = new IssuesView();

                break;

            case "Settings":

                PageTitle.Text = "GitHub 设置";
                PageDescription.Text = "配置仓库与访问凭据";

                PageContent.Content = new SettingsView();

                break;
        }
    }
}
