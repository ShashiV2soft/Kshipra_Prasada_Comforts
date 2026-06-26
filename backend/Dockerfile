FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ["src/LodgingService.Domain/LodgingService.Domain.csproj", "src/LodgingService.Domain/"]
COPY ["src/LodgingService.Application/LodgingService.Application.csproj", "src/LodgingService.Application/"]
COPY ["src/LodgingService.Infrastructure/LodgingService.Infrastructure.csproj", "src/LodgingService.Infrastructure/"]
COPY ["src/LodgingService.API/LodgingService.API.csproj", "src/LodgingService.API/"]
RUN dotnet restore "src/LodgingService.API/LodgingService.API.csproj"
COPY . .
RUN dotnet publish "src/LodgingService.API/LodgingService.API.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 5000
ENTRYPOINT ["dotnet", "LodgingService.API.dll"]
